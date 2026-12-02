<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\DocumentTemplate;
use App\Models\Exam;
use App\Models\Institution;
use App\Models\QuestionPaper;
use App\Models\QuestionPaperItem;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\UserNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class QuestionPaperController extends Controller
{
    public function teacherIndex(Request $request): Response
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;
        $status = $request->string('status')->toString() ?: null;

        $papers = QuestionPaper::query()
            ->where('institution_id', $institutionId)
            ->where('submitted_by', $user->id)
            ->when($status, fn ($q) => $q->where('status', $status))
            ->with(['exam:id,name_en,name_bn', 'subject:id,name_en,name_bn,code', 'schoolClass:id,class_level,section_name'])
            ->withCount('items')
            ->orderByDesc('updated_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (QuestionPaper $p) => $this->serializePaperSummary($p));

        return Inertia::render('Teacher/QuestionPapers/Index', [
            'papers' => $papers,
            'filters' => ['status' => $status],
            'sidebar' => app(DashboardController::class)->fullSidebar($user->role?->value ?? 'teacher'),
        ]);
    }

    public function adminIndex(Request $request): Response
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;
        $status = $request->string('status')->toString() ?: null;
        $examId = $request->integer('exam_id') ?: null;

        $papers = QuestionPaper::query()
            ->where('institution_id', $institutionId)
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($examId, fn ($q) => $q->where('exam_id', $examId))
            ->with(['exam:id,name_en,name_bn', 'exam.session:id,session_name', 'subject:id,name_en,name_bn,code', 'schoolClass:id,class_level,section_name', 'submitter:id,name', 'reviewer:id,name', 'items'])
            ->withCount('items')
            ->orderByRaw("CASE status WHEN 'submitted' THEN 1 WHEN 'revision_requested' THEN 2 WHEN 'approved' THEN 3 WHEN 'printed' THEN 4 ELSE 5 END")
            ->orderByDesc('updated_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (QuestionPaper $p) => $this->serializePaperSummary($p, includeItems: true));

        $exams = Exam::query()
            ->where('institution_id', $institutionId)
            ->orderByDesc('created_at')
            ->get(['id', 'name_en']);

        $institution = Institution::current();
        $templates = DocumentTemplate::templatesFor(DocumentTemplate::TYPE_QUESTION_PAPER, $institutionId);

        return Inertia::render('Admin/QuestionPapers/Index', [
            'school' => $institution->toPublicArray(),
            'papers' => $papers,
            'exams' => $exams,
            'templates' => $templates,
            'filters' => [
                'status' => $status,
                'exam_id' => $examId,
                'template_id' => $request->integer('template_id') ?: $templates->first()?->id,
            ],
            'stats' => [
                'submitted' => QuestionPaper::query()->where('institution_id', $institutionId)->where('status', QuestionPaper::STATUS_SUBMITTED)->count(),
                'approved' => QuestionPaper::query()->where('institution_id', $institutionId)->where('status', QuestionPaper::STATUS_APPROVED)->count(),
                'printed' => QuestionPaper::query()->where('institution_id', $institutionId)->where('status', QuestionPaper::STATUS_PRINTED)->count(),
                'draft' => QuestionPaper::query()->where('institution_id', $institutionId)->where('status', QuestionPaper::STATUS_DRAFT)->count(),
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($user->role?->value ?? 'admin'),
        ]);
    }

    public function create(Request $request): Response
    {
        return $this->renderEditor($request, null);
    }

    public function edit(Request $request, QuestionPaper $questionPaper): Response
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: true);
        $questionPaper->load('items');

        return $this->renderEditor($request, $questionPaper);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;
        $validated = $this->validatePaper($request);
        $submitNow = $request->boolean('submit_now');

        $teacherId = Teacher::query()->where('user_id', $user->id)->value('id');
        $attachmentPath = null;
        $attachmentName = null;

        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $attachmentPath = $file->store('question-papers', 'public');
            $attachmentName = $file->getClientOriginalName();
        }

        $paper = DB::transaction(function () use ($validated, $user, $institutionId, $teacherId, $submitNow, $attachmentPath, $attachmentName) {
            $paper = new QuestionPaper;
            $paper->forceFill([
                'institution_id' => $institutionId,
                'exam_id' => $validated['exam_id'] ?? null,
                'subject_id' => $validated['subject_id'],
                'class_id' => $validated['class_id'] ?? null,
                'teacher_id' => $teacherId,
                'submitted_by' => $user->id,
                'title_en' => $validated['title_en'],
                'title_bn' => $validated['title_bn'] ?? null,
                'language' => $validated['language'],
                'term_label' => $validated['term_label'] ?? null,
                'time_allowed_minutes' => $validated['time_allowed_minutes'],
                'full_marks' => $validated['full_marks'],
                'pass_marks' => $validated['pass_marks'] ?? null,
                'instructions_en' => $validated['instructions_en'] ?? null,
                'instructions_bn' => $validated['instructions_bn'] ?? null,
                'print_layout' => $validated['print_layout'],
                'attachment_path' => $attachmentPath,
                'attachment_name' => $attachmentName,
                'status' => $submitNow ? QuestionPaper::STATUS_SUBMITTED : QuestionPaper::STATUS_DRAFT,
                'submitted_at' => $submitNow ? now() : null,
            ])->save();

            $this->syncItems($paper, $validated['items'] ?? []);

            return $paper;
        });

        if ($submitNow) {
            $this->notifyReviewersOfSubmission($paper, $user->name);
        }

        ActivityLog::record(
            $user,
            $submitNow ? 'submitted question paper' : 'saved question paper draft',
            $paper->title_en,
            QuestionPaper::class,
            $paper->id
        );

        $targetRoute = $this->isManager($user) ? 'admin.question-papers.index' : 'teacher.questions.index';

        return to_route($targetRoute)
            ->with('flash.message', $submitNow ? 'Question paper submitted for approval and printing.' : 'Question paper saved as draft.');
    }

    public function update(Request $request, QuestionPaper $questionPaper): RedirectResponse
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: true);
        $user = $request->user();

        if (in_array($questionPaper->status, [QuestionPaper::STATUS_APPROVED, QuestionPaper::STATUS_PRINTED], true) && ! $this->isManager($user)) {
            return back()->withErrors(['status' => 'Approved or printed question papers cannot be modified by teachers without a revision request.']);
        }

        $validated = $this->validatePaper($request);
        $submitNow = $request->boolean('submit_now');

        DB::transaction(function () use ($request, $questionPaper, $validated, $submitNow): void {
            $attributes = [
                'exam_id' => $validated['exam_id'] ?? null,
                'subject_id' => $validated['subject_id'],
                'class_id' => $validated['class_id'] ?? null,
                'title_en' => $validated['title_en'],
                'title_bn' => $validated['title_bn'] ?? null,
                'language' => $validated['language'],
                'term_label' => $validated['term_label'] ?? null,
                'time_allowed_minutes' => $validated['time_allowed_minutes'],
                'full_marks' => $validated['full_marks'],
                'pass_marks' => $validated['pass_marks'] ?? null,
                'instructions_en' => $validated['instructions_en'] ?? null,
                'instructions_bn' => $validated['instructions_bn'] ?? null,
                'print_layout' => $validated['print_layout'],
            ];

            if ($request->hasFile('attachment')) {
                if ($questionPaper->attachment_path && Storage::disk('public')->exists($questionPaper->attachment_path)) {
                    Storage::disk('public')->delete($questionPaper->attachment_path);
                }
                $file = $request->file('attachment');
                $attributes['attachment_path'] = $file->store('question-papers', 'public');
                $attributes['attachment_name'] = $file->getClientOriginalName();
            } elseif ($request->boolean('remove_attachment') && $questionPaper->attachment_path) {
                if (Storage::disk('public')->exists($questionPaper->attachment_path)) {
                    Storage::disk('public')->delete($questionPaper->attachment_path);
                }
                $attributes['attachment_path'] = null;
                $attributes['attachment_name'] = null;
            }

            if ($submitNow && in_array($questionPaper->status, [QuestionPaper::STATUS_DRAFT, QuestionPaper::STATUS_REVISION_REQUESTED], true)) {
                $attributes['status'] = QuestionPaper::STATUS_SUBMITTED;
                $attributes['submitted_at'] = now();
            }

            $questionPaper->forceFill($attributes)->save();
            $this->syncItems($questionPaper, $validated['items'] ?? []);
        });

        if ($submitNow) {
            $this->notifyReviewersOfSubmission($questionPaper, $user->name);
        }

        ActivityLog::record($user, 'updated question paper', $questionPaper->title_en, QuestionPaper::class, $questionPaper->id);

        $targetRoute = $this->isManager($user) ? 'admin.question-papers.index' : 'teacher.questions.index';

        return to_route($targetRoute)
            ->with('flash.message', $submitNow ? 'Question paper submitted for examination review.' : 'Question paper updated successfully.');
    }

    public function submit(Request $request, QuestionPaper $questionPaper): RedirectResponse
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: true);

        $questionPaper->forceFill([
            'status' => QuestionPaper::STATUS_SUBMITTED,
            'submitted_at' => now(),
        ])->save();

        $this->notifyReviewersOfSubmission($questionPaper, $request->user()->name);

        ActivityLog::record($request->user(), 'submitted question paper', $questionPaper->title_en, QuestionPaper::class, $questionPaper->id);

        return back()->with('flash.message', 'Question paper submitted to the exam committee.');
    }

    public function review(Request $request, QuestionPaper $questionPaper): RedirectResponse
    {
        abort_unless($this->isManager($request->user()), 403);

        $validated = $request->validate([
            'status' => ['required', 'in:approved,revision_requested,printed'],
            'review_notes' => ['nullable', 'string', 'max:1500'],
        ]);

        if ($validated['status'] === QuestionPaper::STATUS_REVISION_REQUESTED && ! filled($validated['review_notes'] ?? null)) {
            return back()->withErrors(['review_notes' => 'Please enter review notes when requesting revisions.']);
        }

        $questionPaper->forceFill([
            'status' => $validated['status'],
            'review_notes' => $validated['review_notes'] ?? null,
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ])->save();

        if ($questionPaper->submitter) {
            $label = match ($validated['status']) {
                QuestionPaper::STATUS_APPROVED => 'Approved for Print',
                QuestionPaper::STATUS_PRINTED => 'Marked as Printed',
                default => 'Revision Requested',
            };

            UserNotification::notifyUser(
                $questionPaper->submitter,
                "Question Paper {$label}: {$questionPaper->title_en}",
                $validated['review_notes'] ?: "Status updated to {$label} by {$request->user()->name}.",
                'examination',
                "/teacher/questions/{$questionPaper->id}/edit"
            );
        }

        ActivityLog::record(
            $request->user(),
            "marked question paper {$validated['status']}",
            $questionPaper->title_en,
            QuestionPaper::class,
            $questionPaper->id
        );

        return back()->with('flash.message', 'Question paper review status updated.');
    }

    public function print(Request $request, QuestionPaper $questionPaper): Response
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: false);
        $questionPaper->load(['exam.session', 'subject', 'schoolClass', 'submitter:id,name', 'reviewer:id,name', 'items']);

        $showAnswers = $request->boolean('answers');
        $layout = $request->string('layout')->toString();
        if (! in_array($layout, ['single', 'two_column'], true)) {
            $layout = $questionPaper->print_layout ?: 'single';
        }

        if ($this->isManager($request->user()) && $request->boolean('mark_printed') && $questionPaper->status === QuestionPaper::STATUS_APPROVED) {
            $questionPaper->forceFill(['status' => QuestionPaper::STATUS_PRINTED])->save();
        }

        $institution = Institution::current();
        $user = $request->user();
        $template = DocumentTemplate::resolveForRequest(
            DocumentTemplate::TYPE_QUESTION_PAPER,
            $request->integer('template_id') ?: null,
            $institution->id,
        );

        return Inertia::render('Exams/QuestionPaperPrint', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'paper' => [
                'id' => $questionPaper->id,
                'title_en' => $questionPaper->title_en,
                'title_bn' => $questionPaper->title_bn,
                'language' => $questionPaper->language,
                'term_label' => $questionPaper->term_label ?: $questionPaper->exam?->name_en,
                'exam_name_en' => $questionPaper->exam?->name_en,
                'exam_name_bn' => $questionPaper->exam?->name_bn,
                'session_name' => $questionPaper->exam?->session?->session_name,
                'subject_name_en' => $questionPaper->subject?->name_en,
                'subject_name_bn' => $questionPaper->subject?->name_bn,
                'subject_code' => $questionPaper->subject?->code,
                'class_label' => $questionPaper->schoolClass
                    ? trim("{$questionPaper->schoolClass->class_level} - {$questionPaper->schoolClass->section_name}")
                    : $questionPaper->subject?->class_level,
                'time_allowed_minutes' => $questionPaper->time_allowed_minutes,
                'full_marks' => (float) $questionPaper->full_marks,
                'pass_marks' => $questionPaper->pass_marks !== null ? (float) $questionPaper->pass_marks : null,
                'instructions_en' => $questionPaper->instructions_en,
                'instructions_bn' => $questionPaper->instructions_bn,
                'status' => $questionPaper->status,
                'print_layout' => $layout,
                'submitter_name' => $questionPaper->submitter?->name,
                'attachment_url' => $questionPaper->attachment_path ? ($this->isManager($user) ? "/admin/question-papers/{$questionPaper->id}/attachment" : "/teacher/questions/{$questionPaper->id}/attachment") : null,
                'attachment_name' => $questionPaper->attachment_name,
                'items' => $questionPaper->items->map(fn (QuestionPaperItem $item) => [
                    'id' => $item->id,
                    'sort_order' => $item->sort_order,
                    'section_label' => $item->section_label,
                    'question_type' => $item->question_type,
                    'marks' => (float) $item->marks,
                    'stem_text' => $item->stem_text,
                    'sub_questions' => $item->sub_questions ?? [],
                    'options' => $item->options ?? [],
                    'correct_answer' => $showAnswers ? $item->correct_answer : null,
                ]),
            ],
            'showAnswers' => $showAnswers,
            'isManager' => $this->isManager($user),
            'backUrl' => $this->isManager($user) ? '/admin/question-papers' : '/teacher/questions',
        ]);
    }

    public function downloadAttachment(Request $request, QuestionPaper $questionPaper): StreamedResponse
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: false);
        abort_unless($questionPaper->attachment_path && Storage::disk('public')->exists($questionPaper->attachment_path), 404);

        return Storage::disk('public')->download(
            $questionPaper->attachment_path,
            $questionPaper->attachment_name ?: basename($questionPaper->attachment_path)
        );
    }

    public function destroy(Request $request, QuestionPaper $questionPaper): RedirectResponse
    {
        $this->authorizeAccess($request, $questionPaper, forWrite: true);

        if ($questionPaper->attachment_path && Storage::disk('public')->exists($questionPaper->attachment_path)) {
            Storage::disk('public')->delete($questionPaper->attachment_path);
        }

        $title = $questionPaper->title_en;
        $questionPaper->delete();

        ActivityLog::record($request->user(), 'deleted question paper', $title);

        return back()->with('flash.message', 'Question paper deleted.');
    }

    protected function renderEditor(Request $request, ?QuestionPaper $questionPaper): Response
    {
        $institutionId = Institution::current()->id;
        $user = $request->user();

        $exams = Exam::query()
            ->where('institution_id', $institutionId)
            ->orderByDesc('created_at')
            ->get(['id', 'name_en', 'name_bn']);

        $subjects = Subject::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->orderBy('class_level')
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'name_bn', 'code', 'class_level', 'full_marks', 'pass_marks']);

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institutionId)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name']);

        return Inertia::render('Teacher/QuestionPapers/Editor', [
            'paper' => $questionPaper ? [
                'id' => $questionPaper->id,
                'exam_id' => $questionPaper->exam_id,
                'subject_id' => $questionPaper->subject_id,
                'class_id' => $questionPaper->class_id,
                'title_en' => $questionPaper->title_en,
                'title_bn' => $questionPaper->title_bn,
                'language' => $questionPaper->language,
                'term_label' => $questionPaper->term_label,
                'time_allowed_minutes' => $questionPaper->time_allowed_minutes,
                'full_marks' => (float) $questionPaper->full_marks,
                'pass_marks' => $questionPaper->pass_marks !== null ? (float) $questionPaper->pass_marks : null,
                'instructions_en' => $questionPaper->instructions_en,
                'instructions_bn' => $questionPaper->instructions_bn,
                'print_layout' => $questionPaper->print_layout,
                'status' => $questionPaper->status,
                'review_notes' => $questionPaper->review_notes,
                'attachment_name' => $questionPaper->attachment_name,
                'items' => $questionPaper->items->map(fn (QuestionPaperItem $i) => [
                    'section_label' => $i->section_label ?? '',
                    'question_type' => $i->question_type,
                    'marks' => (float) $i->marks,
                    'stem_text' => $i->stem_text,
                    'sub_questions' => $i->sub_questions ?? [],
                    'options' => $i->options ?? [],
                    'correct_answer' => $i->correct_answer ?? '',
                ])->values()->all(),
            ] : null,
            'exams' => $exams,
            'subjects' => $subjects,
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
            ]),
            'isManager' => $this->isManager($user),
            'routePrefix' => $this->isManager($user) ? '/admin/question-papers' : '/teacher/questions',
            'sidebar' => app(DashboardController::class)->fullSidebar($user->role?->value ?? 'teacher'),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function validatePaper(Request $request): array
    {
        return $request->validate([
            'exam_id' => ['nullable', 'exists:exams,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'class_id' => ['nullable', 'exists:classes_and_sections,id'],
            'title_en' => ['required', 'string', 'max:255'],
            'title_bn' => ['nullable', 'string', 'max:255'],
            'language' => ['required', 'in:bn,en,both'],
            'term_label' => ['nullable', 'string', 'max:120'],
            'time_allowed_minutes' => ['required', 'integer', 'min:10', 'max:360'],
            'full_marks' => ['required', 'numeric', 'min:1', 'max:500'],
            'pass_marks' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'instructions_en' => ['nullable', 'string', 'max:2000'],
            'instructions_bn' => ['nullable', 'string', 'max:2000'],
            'print_layout' => ['required', 'in:single,two_column'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,doc,docx,png,jpg,jpeg', 'max:10240'],
            'items' => ['nullable', 'array'],
            'items.*.section_label' => ['nullable', 'string', 'max:120'],
            'items.*.question_type' => ['required', 'in:cq,mcq,short,essay,fill_blank'],
            'items.*.marks' => ['required', 'numeric', 'min:0.5', 'max:200'],
            'items.*.stem_text' => ['required', 'string', 'max:4000'],
            'items.*.sub_questions' => ['nullable', 'array'],
            'items.*.sub_questions.*.label' => ['required_with:items.*.sub_questions', 'string', 'max:20'],
            'items.*.sub_questions.*.text' => ['required_with:items.*.sub_questions', 'string', 'max:1500'],
            'items.*.sub_questions.*.marks' => ['required_with:items.*.sub_questions', 'numeric', 'min:0.5', 'max:50'],
            'items.*.options' => ['nullable', 'array'],
            'items.*.correct_answer' => ['nullable', 'string', 'max:500'],
        ]);
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     */
    protected function syncItems(QuestionPaper $paper, array $items): void
    {
        $paper->items()->delete();

        foreach (array_values($items) as $index => $item) {
            $record = new QuestionPaperItem;
            $record->forceFill([
                'question_paper_id' => $paper->id,
                'sort_order' => $index + 1,
                'section_label' => $item['section_label'] ?? null,
                'question_type' => $item['question_type'],
                'marks' => $item['marks'],
                'stem_text' => $item['stem_text'],
                'sub_questions' => ! empty($item['sub_questions']) ? array_values($item['sub_questions']) : null,
                'options' => ! empty($item['options']) ? $item['options'] : null,
                'correct_answer' => $item['correct_answer'] ?? null,
            ])->save();
        }
    }

    protected function authorizeAccess(Request $request, QuestionPaper $questionPaper, bool $forWrite): void
    {
        $user = $request->user();
        abort_unless($questionPaper->institution_id === Institution::current()->id, 403);

        if ($this->isManager($user)) {
            return;
        }

        abort_unless($questionPaper->submitted_by === $user->id, 403);
    }

    protected function isManager($user): bool
    {
        return in_array($user?->role, [UserRole::ADMIN, UserRole::HEADMASTER], true);
    }

    protected function notifyReviewersOfSubmission(QuestionPaper $paper, string $actorName): void
    {
        foreach (['admin', 'headmaster'] as $role) {
            UserNotification::notifyRole(
                $role,
                "Question Paper Submitted: {$paper->title_en}",
                "{$actorName} submitted a question paper for review & printing.",
                'examination',
                '/admin/question-papers'
            );
        }
    }

    /**
     * @return array<string, mixed>
     */
    protected function serializePaperSummary(QuestionPaper $p, bool $includeItems = false): array
    {
        return [
            'id' => $p->id,
            'title_en' => $p->title_en,
            'title_bn' => $p->title_bn,
            'language' => $p->language,
            'term_label' => $p->term_label,
            'status' => $p->status,
            'full_marks' => (float) $p->full_marks,
            'pass_marks' => $p->pass_marks !== null ? (float) $p->pass_marks : null,
            'time_allowed_minutes' => $p->time_allowed_minutes,
            'print_layout' => $p->print_layout ?: 'single',
            'instructions_en' => $p->instructions_en,
            'instructions_bn' => $p->instructions_bn,
            'items_count' => $p->items_count ?? 0,
            'has_attachment' => filled($p->attachment_path),
            'attachment_name' => $p->attachment_name,
            'review_notes' => $p->review_notes,
            'exam_name' => $p->exam?->name_en,
            'exam_name_en' => $p->exam?->name_en,
            'exam_name_bn' => $p->exam?->name_bn,
            'session_name' => $p->exam?->session?->session_name,
            'subject_name' => $p->subject?->name_en,
            'subject_name_en' => $p->subject?->name_en,
            'subject_name_bn' => $p->subject?->name_bn,
            'subject_code' => $p->subject?->code,
            'class_label' => $p->schoolClass
                ? trim("{$p->schoolClass->class_level} - {$p->schoolClass->section_name}")
                : null,
            'submitter_name' => $p->submitter?->name,
            'reviewer_name' => $p->reviewer?->name,
            'submitted_at' => $p->submitted_at?->toDateTimeString(),
            'updated_at' => $p->updated_at?->toDateTimeString(),
            'items' => $includeItems
                ? $p->items->map(fn (QuestionPaperItem $item) => [
                    'id' => $item->id,
                    'sort_order' => $item->sort_order,
                    'section_label' => $item->section_label,
                    'question_type' => $item->question_type,
                    'marks' => (float) $item->marks,
                    'stem_text' => $item->stem_text,
                    'sub_questions' => $item->sub_questions ?? [],
                    'options' => $item->options ?? [],
                    'correct_answer' => null,
                ])->values()->all()
                : [],
        ];
    }
}
