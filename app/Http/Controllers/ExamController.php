<?php

namespace App\Http\Controllers;

use App\Helpers\GradeScale;
use App\Models\AcademicSession;
use App\Models\Exam;
use App\Models\Institution;
use App\Models\Mark;
use App\Models\Student;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExamController extends Controller
{
    public function index(Request $request): Response
    {
        $exams = Exam::query()
            ->with(['institution:id,name_en', 'session:id,session_name'])
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->through(fn (Exam $e) => [
                'id' => $e->id,
                'name_en' => $e->name_en,
                'name_bn' => $e->name_bn,
                'exam_type' => $e->exam_type,
                'start_date' => $e->start_date?->toDateString(),
                'end_date' => $e->end_date?->toDateString(),
                'is_published' => (bool) $e->is_published,
                'session_name' => $e->session?->session_name,
                'institution_name' => $e->institution?->name_en,
                'created_at' => $e->created_at?->toDateString(),
            ]);

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Exams/Index', [
            'exams' => $exams,
            'isTeacherPortal' => $userRole === 'teacher',
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Exams/Create', [
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'sessions' => AcademicSession::select('id', 'session_name')
                ->orderBy('session_name', 'desc')
                ->get()
                ->map(fn (AcademicSession $s) => ['value' => $s->id, 'label' => $s->session_name]),
            'examTypes' => ['Half Yearly', 'Final', 'Test Exam', 'Pre-Test', 'Model Test', 'Annual', 'Mid Term', 'Quarterly'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'session_id' => ['required', 'exists:academic_sessions,id'],
            'name_en' => ['required', 'string', 'max:255'],
            'name_bn' => ['nullable', 'string', 'max:255'],
            'exam_type' => ['required', 'string', 'max:30'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'is_published' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $validated['institution_id'] = Institution::current()->id;

        (new Exam)->forceFill($validated)->save();

        return to_route('admin.exams.index')
            ->with('flash.message', 'Exam created successfully.');
    }

    public function edit(Exam $exam): Response
    {
        $exam->load(['institution', 'session']);

        return Inertia::render('Admin/Exams/Edit', [
            'exam' => [
                'id' => $exam->id,
                'institution_id' => $exam->institution_id,
                'session_id' => $exam->session_id,
                'name_en' => $exam->name_en,
                'name_bn' => $exam->name_bn,
                'exam_type' => $exam->exam_type,
                'start_date' => $exam->start_date?->toDateString(),
                'end_date' => $exam->end_date?->toDateString(),
                'is_published' => (bool) $exam->is_published,
                'description' => $exam->description,
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'sessions' => AcademicSession::select('id', 'session_name')
                ->orderBy('session_name', 'desc')
                ->get()
                ->map(fn (AcademicSession $s) => ['value' => $s->id, 'label' => $s->session_name]),
            'examTypes' => ['Half Yearly', 'Final', 'Test Exam', 'Pre-Test', 'Model Test', 'Annual', 'Mid Term', 'Quarterly'],
        ]);
    }

    public function update(Request $request, Exam $exam): RedirectResponse
    {
        $validated = $request->validate([
            'session_id' => ['required', 'exists:academic_sessions,id'],
            'name_en' => ['required', 'string', 'max:255'],
            'name_bn' => ['nullable', 'string', 'max:255'],
            'exam_type' => ['required', 'string', 'max:30'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'is_published' => ['boolean'],
            'description' => ['nullable', 'string'],
        ]);

        $validated['institution_id'] = Institution::current()->id;

        $exam->forceFill($validated)->save();

        return to_route('admin.exams.index')
            ->with('flash.message', 'Exam updated successfully.');
    }

    public function destroy(Exam $exam): RedirectResponse
    {
        $exam->delete();

        return to_route('admin.exams.index')
            ->with('flash.message', 'Exam deleted successfully.');
    }

    public function marks(Request $request, Exam $exam): Response
    {
        $exam->load(['institution:id,name_en', 'session:id,session_name']);
        $classId = $request->integer('class_id') ?: null;

        $classes = \App\Models\ClassesAndSection::query()
            ->where('institution_id', $exam->institution_id)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name', 'shift'])
            ->map(fn ($c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
            ])
            ->values()
            ->all();

        $selectedClass = $classId
            ? \App\Models\ClassesAndSection::query()->find($classId)
            : null;

        $subjects = Subject::query()
            ->where('institution_id', $exam->institution_id)
            ->where('is_active', true)
            ->when($selectedClass, fn ($q) => $q->where('class_level', $selectedClass->class_level))
            ->select([
                'id',
                'name_en',
                'class_level',
                'subject_type',
                'full_marks',
                'pass_marks',
                'written_full_marks',
                'written_pass_marks',
                'mcq_full_marks',
                'mcq_pass_marks',
                'practical_full_marks',
                'practical_pass_marks',
            ])
            ->orderBy('name_en')
            ->get()
            ->map(fn (Subject $s) => [
                'id' => $s->id,
                'name_en' => $s->name_en,
                'class_level' => $s->class_level,
                'subject_type' => $s->subject_type ?? 'compulsory',
                'full_marks' => (float) $s->full_marks,
                'pass_marks' => (float) $s->pass_marks,
                'written_full_marks' => $s->written_full_marks !== null ? (float) $s->written_full_marks : null,
                'written_pass_marks' => $s->written_pass_marks !== null ? (float) $s->written_pass_marks : null,
                'mcq_full_marks' => $s->mcq_full_marks !== null ? (float) $s->mcq_full_marks : null,
                'mcq_pass_marks' => $s->mcq_pass_marks !== null ? (float) $s->mcq_pass_marks : null,
                'practical_full_marks' => $s->practical_full_marks !== null ? (float) $s->practical_full_marks : null,
                'practical_pass_marks' => $s->practical_pass_marks !== null ? (float) $s->practical_pass_marks : null,
            ])
            ->all();

        $students = Student::query()
            ->where('institution_id', $exam->institution_id)
            ->where('is_active', true)
            ->when($classId, fn ($q) => $q->where('class_id', $classId))
            ->select('id', 'name_en', 'roll_number', 'class_id')
            ->with('class:id,class_level,section_name')
            ->orderBy('roll_number')
            ->get()
            ->map(fn (Student $s) => [
                'id' => $s->id,
                'name_en' => $s->name_en,
                'roll_number' => $s->roll_number,
                'class_id' => $s->class_id,
                'class_level' => $s->class?->class_level,
                'section' => $s->class?->section_name,
            ])
            ->values()
            ->all();

        $existingMarks = Mark::query()
            ->where('exam_id', $exam->id)
            ->when($classId, fn ($q) => $q->whereHas('student', fn ($sq) => $sq->where('class_id', $classId)))
            ->get()
            ->keyBy(fn (Mark $m) => $m->student_id.'-'.$m->subject_id)
            ->map(fn (Mark $m) => [
                'written' => $m->written_marks !== null ? (float) $m->written_marks : null,
                'mcq' => $m->mcq_marks !== null ? (float) $m->mcq_marks : null,
                'practical' => $m->practical_marks !== null ? (float) $m->practical_marks : null,
                'is_absent' => (bool) $m->is_absent,
                'remarks' => $m->remarks,
            ]);

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Exams/Marks', [
            'exam' => [
                'id' => $exam->id,
                'name_en' => $exam->name_en,
                'exam_type' => $exam->exam_type,
                'institution_name' => $exam->institution?->name_en,
                'session_name' => $exam->session?->session_name,
            ],
            'classes' => $classes,
            'selectedClassId' => $classId,
            'subjects' => $subjects,
            'students' => $students,
            'marks' => $existingMarks,
            'marksRoutePrefix' => $userRole === 'teacher' ? '/teacher/exams' : '/admin/exams',
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function updateMarks(Request $request, Exam $exam): RedirectResponse
    {
        $validated = $request->validate([
            'class_id' => ['nullable', 'integer'],
            'marks' => ['required', 'array'],
            'marks.*.student_id' => ['required', 'exists:students,id'],
            'marks.*.subject_id' => ['required', 'exists:subjects,id'],
            'marks.*.written_marks' => ['nullable', 'numeric', 'min:0', 'max:200'],
            'marks.*.mcq_marks' => ['nullable', 'numeric', 'min:0', 'max:200'],
            'marks.*.practical_marks' => ['nullable', 'numeric', 'min:0', 'max:200'],
            'marks.*.is_absent' => ['boolean'],
            'marks.*.remarks' => ['nullable', 'string', 'max:500'],
        ]);

        $subjects = Subject::query()
            ->whereIn('id', collect($validated['marks'])->pluck('subject_id')->unique())
            ->get()
            ->keyBy('id');

        $savedCount = 0;

        foreach ($validated['marks'] as $entry) {
            $hasAnyInput = ($entry['written_marks'] ?? null) !== null
                || ($entry['mcq_marks'] ?? null) !== null
                || ($entry['practical_marks'] ?? null) !== null
                || (bool) ($entry['is_absent'] ?? false);

            $existingMark = Mark::query()->where([
                'exam_id' => $exam->id,
                'subject_id' => $entry['subject_id'],
                'student_id' => $entry['student_id'],
            ])->first();

            if (! $hasAnyInput && ! $existingMark) {
                continue;
            }

            $written = (float) ($entry['written_marks'] ?? 0);
            $mcq = (float) ($entry['mcq_marks'] ?? 0);
            $practical = (float) ($entry['practical_marks'] ?? 0);
            $total = $written + $mcq + $practical;
            $isAbsent = (bool) ($entry['is_absent'] ?? false);

            $subject = $subjects->get($entry['subject_id']);
            $fullMarks = (float) ($subject?->full_marks ?: 100);
            $passMarks = (float) ($subject?->pass_marks ?: 33);

            if (! $isAbsent && $total > $fullMarks) {
                return back()->withErrors([
                    'marks' => "Marks for {$subject?->name_en} ({$total}) cannot exceed full marks ({$fullMarks}).",
                ]);
            }

            $componentFailed = ! $isAbsent && $subject && (
                ($subject->written_pass_marks !== null && $written < (float) $subject->written_pass_marks) ||
                ($subject->mcq_pass_marks !== null && $mcq < (float) $subject->mcq_pass_marks) ||
                ($subject->practical_pass_marks !== null && $practical < (float) $subject->practical_pass_marks)
            );

            if ($isAbsent) {
                $grade = ['grade' => null, 'point' => null];
            } elseif ($componentFailed) {
                $grade = ['grade' => 'F', 'point' => 0.00];
            } else {
                $grade = GradeScale::calculate($total, $fullMarks, $passMarks);
            }

            $mark = $existingMark ?? new Mark;

            $mark->forceFill([
                'exam_id' => $exam->id,
                'subject_id' => $entry['subject_id'],
                'student_id' => $entry['student_id'],
                'written_marks' => $written,
                'mcq_marks' => $mcq,
                'practical_marks' => $practical,
                'total_marks' => $total,
                'grade_letter' => $grade['grade'],
                'grade_point' => $grade['point'],
                'is_absent' => $isAbsent,
                'remarks' => $entry['remarks'] ?? null,
            ])->save();

            $savedCount++;
        }

        \App\Models\ActivityLog::record(
            $request->user(),
            'updated exam marks',
            "{$exam->name_en} ({$savedCount} entries)",
            Exam::class,
            $exam->id
        );

        $redirectRoute = $request->user()?->role?->value === 'teacher'
            ? 'teacher.exams.marks'
            : 'admin.exams.marks';

        $params = ['exam' => $exam->id];
        if (! empty($validated['class_id'])) {
            $params['class_id'] = $validated['class_id'];
        }

        return to_route($redirectRoute, $params)
            ->with('flash.message', "Marks updated successfully ({$savedCount} record(s)).");
    }
}
