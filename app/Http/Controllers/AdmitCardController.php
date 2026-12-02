<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\AdmitCardTemplate;
use App\Models\ClassesAndSection;
use App\Models\Exam;
use App\Models\ExamSchedule;
use App\Models\FeeInvoice;
use App\Models\Institution;
use App\Models\Student;
use App\Services\FeeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdmitCardController extends Controller
{
    public function __construct(private readonly FeeService $fees) {}

    public function index(Request $request): Response
    {
        $institution = Institution::current();
        AdmitCardTemplate::ensureDefault($institution->id);

        $exams = Exam::query()
            ->where('institution_id', $institution->id)
            ->with('session:id,session_name')
            ->orderByDesc('created_at')
            ->get(['id', 'name_en', 'name_bn', 'exam_type', 'start_date', 'end_date', 'session_id']);

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institution->id)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name', 'shift', 'room_number']);

        $templates = AdmitCardTemplate::query()
            ->where('institution_id', $institution->id)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get();

        $examId = $request->integer('exam_id') ?: $exams->first()?->id;
        $classId = $request->integer('class_id') ?: $classes->first()?->id;
        $templateId = $request->integer('template_id') ?: $templates->first()?->id;

        $activeExam = $examId ? $exams->firstWhere('id', $examId) : null;
        $year = $activeExam?->start_date?->format('Y') ?? now()->format('Y');

        $classSchedules = ($examId && $classId)
            ? ExamSchedule::query()
                ->where('exam_id', $examId)
                ->where('class_id', $classId)
                ->with('subject:id,name_en,name_bn,code')
                ->orderBy('exam_date')
                ->orderBy('start_time')
                ->get()
                ->map(fn (ExamSchedule $sch) => [
                    'id' => $sch->id,
                    'exam_date' => $sch->exam_date?->toDateString(),
                    'start_time' => $sch->start_time,
                    'end_time' => $sch->end_time,
                    'subject_name' => $sch->subject?->name_en,
                    'subject_name_bn' => $sch->subject?->name_bn,
                    'subject_code' => $sch->subject?->code,
                    'room_number' => $sch->room_number,
                    'seat_range' => $sch->seat_range,
                ])
                ->values()
                ->all()
            : [];

        $students = $classId
            ? Student::query()
                ->where('institution_id', $institution->id)
                ->where('class_id', $classId)
                ->where('is_active', true)
                ->with(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name'])
                ->orderBy('roll_number')
                ->get()
                ->map(fn (Student $s) => $this->formatStudentCardFields($s, $activeExam, $year, []))
            : collect();

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Exams/AdmitCards', [
            'school' => $institution->toPublicArray(),
            'exams' => $exams->map(fn (Exam $e) => [
                'id' => $e->id,
                'name_en' => $e->name_en,
                'name_bn' => $e->name_bn,
                'exam_type' => $e->exam_type,
                'session_name' => $e->session?->session_name,
                'start_date' => $e->start_date?->toDateString(),
                'end_date' => $e->end_date?->toDateString(),
            ]),
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
                'shift' => $c->shift ?? 'general',
                'room_number' => $c->room_number,
            ]),
            'templates' => $templates,
            'students' => $students,
            'schedules' => $classSchedules,
            'scheduleCount' => count($classSchedules),
            'filters' => [
                'exam_id' => $examId,
                'class_id' => $classId,
                'template_id' => $templateId,
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function storeTemplate(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $validated = $this->validateTemplate($request);

        if ($validated['is_default']) {
            AdmitCardTemplate::query()->where('institution_id', $institutionId)->update(['is_default' => false]);
        }

        $template = new AdmitCardTemplate;
        $template->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
        ])->save();

        ActivityLog::record($request->user(), 'created admit card template', $template->name, AdmitCardTemplate::class, $template->id);

        return back()->with('flash.message', 'Admit card template created successfully.');
    }

    public function updateTemplate(Request $request, AdmitCardTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        $validated = $this->validateTemplate($request);

        if ($validated['is_default']) {
            AdmitCardTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('id', '!=', $template->id)
                ->update(['is_default' => false]);
        }

        $template->forceFill($validated)->save();

        ActivityLog::record($request->user(), 'updated admit card template', $template->name, AdmitCardTemplate::class, $template->id);

        return back()->with('flash.message', 'Admit card template updated successfully.');
    }

    public function destroyTemplate(Request $request, AdmitCardTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        if (AdmitCardTemplate::query()->where('institution_id', $institutionId)->count() <= 1) {
            return back()->withErrors(['template' => 'At least one admit card template must remain active.']);
        }

        $wasDefault = $template->is_default;
        $name = $template->name;
        $template->delete();

        if ($wasDefault) {
            $first = AdmitCardTemplate::query()->where('institution_id', $institutionId)->first();
            if ($first) {
                $first->forceFill(['is_default' => true])->save();
            }
        }

        ActivityLog::record($request->user(), 'deleted admit card template', $name);

        return back()->with('flash.message', 'Admit card template deleted.');
    }

    public function print(Request $request): Response
    {
        $institution = Institution::current();
        $defaultTemplate = AdmitCardTemplate::ensureDefault($institution->id);

        $examId = $request->integer('exam_id');
        $classId = $request->integer('class_id');
        $studentId = $request->integer('student_id');
        $templateId = $request->integer('template_id') ?: $defaultTemplate->id;

        $exam = $examId
            ? Exam::query()->with('session')->findOrFail($examId)
            : Exam::query()->with('session')->where('institution_id', $institution->id)->orderByDesc('created_at')->firstOrFail();

        $template = AdmitCardTemplate::query()
            ->where('institution_id', $institution->id)
            ->find($templateId) ?? $defaultTemplate;

        $studentsQuery = Student::query()
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->with(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name'])
            ->orderBy('roll_number');

        if ($studentId) {
            $studentsQuery->whereKey($studentId);
        } elseif ($classId) {
            $studentsQuery->where('class_id', $classId);
        }

        $students = $studentsQuery->get();

        $schedulesByClass = ExamSchedule::query()
            ->where('exam_id', $exam->id)
            ->whereIn('class_id', $students->pluck('class_id')->unique()->filter())
            ->with('subject:id,name_en,name_bn,code')
            ->orderBy('exam_date')
            ->orderBy('start_time')
            ->get()
            ->groupBy('class_id');

        $cards = $this->buildCardsPayload($students, $exam, $schedulesByClass, $template);

        return Inertia::render('Exams/AdmitCardPrint', [
            'school' => $institution->toPublicArray(),
            'exam' => [
                'id' => $exam->id,
                'name_en' => $exam->name_en,
                'name_bn' => $exam->name_bn,
                'exam_type' => $exam->exam_type,
                'session_name' => $exam->session?->session_name,
                'start_date' => $exam->start_date?->toDateString(),
                'end_date' => $exam->end_date?->toDateString(),
            ],
            'template' => $template,
            'cards' => $cards,
            'backUrl' => '/admin/admit-cards?exam_id='.$exam->id.($classId ? '&class_id='.$classId : ''),
        ]);
    }

    public function studentIndex(Request $request): Response
    {
        $student = Student::query()
            ->where('user_id', $request->user()->id)
            ->with(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name'])
            ->first();
        $institution = Institution::current();
        $template = AdmitCardTemplate::ensureDefault($institution->id);

        $examsCollection = Exam::query()
            ->where('institution_id', $institution->id)
            ->with('session')
            ->orderByDesc('created_at')
            ->get();

        $exams = $examsCollection->map(fn (Exam $e) => [
            'id' => $e->id,
            'name_en' => $e->name_en,
            'name_bn' => $e->name_bn,
            'exam_type' => $e->exam_type,
            'session_name' => $e->session?->session_name,
            'start_date' => $e->start_date?->toDateString(),
            'end_date' => $e->end_date?->toDateString(),
            'is_published' => (bool) $e->is_published,
        ]);

        $feeDues = $student
            ? (float) FeeInvoice::query()->where('student_id', $student->id)->get()->sum(fn (FeeInvoice $i) => $i->balance())
            : 0.0;

        $blocked = (bool) ($template->require_fee_clearance && $feeDues > 0.0);
        $previewCardsByExam = [];

        if ($student && ! $blocked) {
            foreach ($examsCollection as $ex) {
                $schedulesByClass = ExamSchedule::query()
                    ->where('exam_id', $ex->id)
                    ->where('class_id', $student->class_id)
                    ->with('subject:id,name_en,name_bn,code')
                    ->orderBy('exam_date')
                    ->orderBy('start_time')
                    ->get()
                    ->groupBy('class_id');

                $built = $this->buildCardsPayload(collect([$student]), $ex, $schedulesByClass, $template);
                $previewCardsByExam[(string) $ex->id] = $built[0] ?? null;
            }
        }

        return Inertia::render('Student/AdmitCards/Index', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'student' => $student ? [
                'id' => $student->id,
                'name_en' => $student->name_en,
                'roll_number' => $student->roll_number,
                'class_label' => $student->class ? trim("{$student->class->class_level} - {$student->class->section_name}") : null,
                'due_balance' => round($feeDues, 2),
                'fee_cleared' => $feeDues <= 0.0,
            ] : null,
            'exams' => $exams,
            'previewCardsByExam' => $previewCardsByExam,
            'requireFeeClearance' => (bool) $template->require_fee_clearance,
            'sidebar' => app(DashboardController::class)->studentSidebar(),
        ]);
    }

    public function studentPrint(Request $request, Exam $exam): Response
    {
        $student = Student::query()
            ->where('user_id', $request->user()->id)
            ->with(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name'])
            ->firstOrFail();

        return $this->renderSingleStudentCard($student, $exam, '/student/admit-cards');
    }

    public function parentIndex(Request $request): Response
    {
        $children = $request->user()->children()->with(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name'])->get();
        $institution = Institution::current();
        $template = AdmitCardTemplate::ensureDefault($institution->id);

        $examsCollection = Exam::query()
            ->where('institution_id', $institution->id)
            ->with('session')
            ->orderByDesc('created_at')
            ->get();

        $exams = $examsCollection->map(fn (Exam $e) => [
            'id' => $e->id,
            'name_en' => $e->name_en,
            'name_bn' => $e->name_bn,
            'exam_type' => $e->exam_type,
            'session_name' => $e->session?->session_name,
            'start_date' => $e->start_date?->toDateString(),
            'end_date' => $e->end_date?->toDateString(),
        ]);

        $previewCards = [];
        foreach ($children as $child) {
            $dues = (float) FeeInvoice::query()->where('student_id', $child->id)->get()->sum(fn (FeeInvoice $i) => $i->balance());
            if ($template->require_fee_clearance && $dues > 0.0) {
                continue;
            }

            foreach ($examsCollection as $ex) {
                $schedulesByClass = ExamSchedule::query()
                    ->where('exam_id', $ex->id)
                    ->where('class_id', $child->class_id)
                    ->with('subject:id,name_en,name_bn,code')
                    ->orderBy('exam_date')
                    ->orderBy('start_time')
                    ->get()
                    ->groupBy('class_id');

                $built = $this->buildCardsPayload(collect([$child]), $ex, $schedulesByClass, $template);
                $previewCards["{$child->id}-{$ex->id}"] = $built[0] ?? null;
            }
        }

        return Inertia::render('Parent/AdmitCards/Index', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'children' => $children->map(function (Student $s) {
                $dues = (float) FeeInvoice::query()->where('student_id', $s->id)->get()->sum(fn (FeeInvoice $i) => $i->balance());

                return [
                    'id' => $s->id,
                    'name_en' => $s->name_en,
                    'name_bn' => $s->name_bn,
                    'roll_number' => $s->roll_number,
                    'class_label' => $s->class ? trim("{$s->class->class_level} - {$s->class->section_name}") : null,
                    'due_balance' => round($dues, 2),
                    'fee_cleared' => $dues <= 0.0,
                ];
            }),
            'exams' => $exams,
            'previewCards' => $previewCards,
            'requireFeeClearance' => (bool) $template->require_fee_clearance,
            'sidebar' => app(DashboardController::class)->parentSidebar(),
        ]);
    }

    public function parentPrint(Request $request, Student $student, Exam $exam): Response
    {
        $isChild = $request->user()->children()->where('students.id', $student->id)->exists();
        abort_unless($isChild, 403);

        $student->load(['class.classTeacher:id,name_en,name_bn', 'academicSession:id,session_name']);

        return $this->renderSingleStudentCard($student, $exam, '/parent/admit-cards');
    }

    protected function renderSingleStudentCard(Student $student, Exam $exam, string $backUrl): Response
    {
        $institution = Institution::current();
        $template = AdmitCardTemplate::ensureDefault($institution->id);
        $exam->load('session');

        $dueBalance = (float) FeeInvoice::query()
            ->where('student_id', $student->id)
            ->get()
            ->sum(fn (FeeInvoice $i) => $i->balance());

        abort_if($template->require_fee_clearance && $dueBalance > 0.0, 403, 'Fee clearance is required before printing this admit card.');

        $schedulesByClass = ExamSchedule::query()
            ->where('exam_id', $exam->id)
            ->where('class_id', $student->class_id)
            ->with('subject:id,name_en,name_bn,code')
            ->orderBy('exam_date')
            ->orderBy('start_time')
            ->get()
            ->groupBy('class_id');

        $cards = $this->buildCardsPayload(collect([$student]), $exam, $schedulesByClass, $template);

        return Inertia::render('Exams/AdmitCardPrint', [
            'school' => $institution->toPublicArray(),
            'exam' => [
                'id' => $exam->id,
                'name_en' => $exam->name_en,
                'name_bn' => $exam->name_bn,
                'exam_type' => $exam->exam_type,
                'session_name' => $exam->session?->session_name,
                'start_date' => $exam->start_date?->toDateString(),
                'end_date' => $exam->end_date?->toDateString(),
            ],
            'template' => $template,
            'cards' => $cards,
            'backUrl' => $backUrl,
        ]);
    }

    /**
     * @param  \Illuminate\Support\Collection<int, Student>  $students
     * @param  \Illuminate\Support\Collection<int, \Illuminate\Support\Collection<int, ExamSchedule>>  $schedulesByClass
     * @return list<array<string, mixed>>
     */
    protected function buildCardsPayload($students, Exam $exam, $schedulesByClass, AdmitCardTemplate $template): array
    {
        $this->fees->syncOverdueStatuses();
        $year = $exam->start_date?->format('Y') ?? now()->format('Y');

        return $students->map(function (Student $s) use ($exam, $schedulesByClass, $year): array {
            $classSchedules = ($schedulesByClass[$s->class_id] ?? collect())->map(fn (ExamSchedule $sch) => [
                'id' => $sch->id,
                'exam_date' => $sch->exam_date?->toDateString(),
                'start_time' => $sch->start_time,
                'end_time' => $sch->end_time,
                'subject_name' => $sch->subject?->name_en,
                'subject_name_bn' => $sch->subject?->name_bn,
                'subject_code' => $sch->subject?->code,
                'room_number' => $sch->room_number ?: $s->class?->room_number,
                'seat_range' => $sch->seat_range,
            ])->values()->all();

            return $this->formatStudentCardFields($s, $exam, $year, $classSchedules);
        })->values()->all();
    }

    /**
     * Format complete student, parent, class, and exam identity fields for admit card preview & print.
     *
     * @param  list<array<string, mixed>>  $schedules
     * @return array<string, mixed>
     */
    protected function formatStudentCardFields(Student $s, ?Exam $exam, string $year, array $schedules): array
    {
        $dues = (float) FeeInvoice::query()
            ->where('student_id', $s->id)
            ->get()
            ->sum(fn (FeeInvoice $inv) => $inv->balance());

        return [
            'id' => $s->id,
            'serial_no' => sprintf('ADM-%s-%02d-%04d', $year, $exam?->id ?? 0, $s->id),
            'student_id' => $s->id,
            'student_uid' => $s->student_uid ?: sprintf('STU-%s-%04d', $year, $s->id),
            'name_en' => $s->name_en,
            'name_bn' => $s->name_bn,
            'father_name_en' => $s->father_name_en,
            'father_name_bn' => $s->father_name_bn,
            'mother_name_en' => $s->mother_name_en,
            'mother_name_bn' => $s->mother_name_bn,
            'date_of_birth' => $s->date_of_birth?->toDateString(),
            'gender' => $s->gender,
            'roll_number' => $s->roll_number,
            'board_roll' => $s->board_roll,
            'board_registration_no' => $s->board_registration_no,
            'photo_url' => $s->photoUrl(),
            'class_level' => $s->class?->class_level,
            'section_name' => $s->class?->section_name,
            'version' => $s->class?->version,
            'group_stream' => $s->class?->group_stream,
            'shift' => $s->class?->shift ?? 'general',
            'room_number' => $s->class?->room_number ?: 'Hall 01',
            'class_teacher_name_en' => $s->class?->classTeacher?->name_en,
            'class_teacher_name_bn' => $s->class?->classTeacher?->name_bn,
            'session_name' => $s->academicSession?->session_name ?? $exam?->session?->session_name,
            'due_balance' => round($dues, 2),
            'fee_cleared' => $dues <= 0.0,
            'schedules' => $schedules,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateTemplate(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'style' => ['required', 'in:classic_board,modern_institutional,compact_dual'],
            'header_title_en' => ['required', 'string', 'max:160'],
            'header_title_bn' => ['required', 'string', 'max:160'],
            'sub_header_en' => ['nullable', 'string', 'max:200'],
            'sub_header_bn' => ['nullable', 'string', 'max:200'],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'paper_size' => ['required', 'in:A4,Letter'],
            'cards_per_page' => ['required', 'integer', 'in:1,2'],
            'show_photo' => ['boolean'],
            'show_schedule' => ['boolean'],
            'show_seat_plan' => ['boolean'],
            'show_fee_clearance' => ['boolean'],
            'require_fee_clearance' => ['boolean'],
            'show_watermark' => ['boolean'],
            'instructions_en' => ['nullable', 'string', 'max:2000'],
            'instructions_bn' => ['nullable', 'string', 'max:2000'],
            'controller_title_en' => ['required', 'string', 'max:120'],
            'controller_title_bn' => ['required', 'string', 'max:120'],
            'class_teacher_label_en' => ['required', 'string', 'max:120'],
            'class_teacher_label_bn' => ['required', 'string', 'max:120'],
            'is_default' => ['boolean'],
        ]);

        foreach (['show_photo', 'show_schedule', 'show_seat_plan', 'show_fee_clearance', 'require_fee_clearance', 'show_watermark', 'is_default'] as $boolKey) {
            $validated[$boolKey] = $request->boolean($boolKey);
        }

        return $validated;
    }
}
