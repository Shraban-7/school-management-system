<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\DocumentTemplate;
use App\Models\Exam;
use App\Models\ExamSchedule;
use App\Models\Institution;
use App\Models\Student;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExamScheduleController extends Controller
{
    public function index(Request $request): Response
    {
        $institutionId = Institution::current()->id;
        $exams = Exam::query()
            ->where('institution_id', $institutionId)
            ->orderByDesc('created_at')
            ->get(['id', 'name_en', 'name_bn', 'exam_type', 'start_date', 'end_date']);

        $examId = $request->integer('exam_id') ?: $exams->first()?->id;
        $classId = $request->integer('class_id') ?: null;

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institutionId)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name', 'shift', 'room_number']);

        $subjects = Subject::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->orderBy('class_level')
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'name_bn', 'code', 'class_level', 'full_marks']);

        $schedules = ExamSchedule::query()
            ->where('institution_id', $institutionId)
            ->when($examId, fn ($q) => $q->where('exam_id', $examId))
            ->when($classId, fn ($q) => $q->where('class_id', $classId))
            ->with([
                'exam:id,name_en,name_bn',
                'schoolClass:id,class_level,section_name,shift',
                'subject:id,name_en,name_bn,code',
            ])
            ->orderBy('exam_date')
            ->orderBy('start_time')
            ->get()
            ->map(fn (ExamSchedule $s) => [
                'id' => $s->id,
                'exam_id' => $s->exam_id,
                'exam_name' => $s->exam?->name_en,
                'class_id' => $s->class_id,
                'class_label' => $s->schoolClass
                    ? trim("{$s->schoolClass->class_level} - {$s->schoolClass->section_name}")
                    : '—',
                'subject_id' => $s->subject_id,
                'subject_name' => $s->subject?->name_en,
                'subject_name_bn' => $s->subject?->name_bn,
                'subject_code' => $s->subject?->code,
                'exam_date' => $s->exam_date?->toDateString(),
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'room_number' => $s->room_number,
                'seat_range' => $s->seat_range,
                'invigilator_name' => $s->invigilator_name,
                'instructions' => $s->instructions,
            ]);

        $userRole = $request->user()?->role?->value ?? 'admin';
        $institution = Institution::current();
        $seatPlanTemplates = DocumentTemplate::templatesFor(DocumentTemplate::TYPE_SEAT_PLAN, $institutionId);
        $seatPlanStudents = $this->buildSeatPlanStudents($institutionId, $classId, 24);

        return Inertia::render('Admin/Exams/Schedules', [
            'school' => $institution->toPublicArray(),
            'seatPlanTemplates' => $seatPlanTemplates,
            'seatPlanStudents' => $seatPlanStudents,
            'exams' => $exams->map(fn (Exam $e) => [
                'id' => $e->id,
                'name_en' => $e->name_en,
                'name_bn' => $e->name_bn,
                'exam_type' => $e->exam_type,
                'start_date' => $e->start_date?->toDateString(),
                'end_date' => $e->end_date?->toDateString(),
            ]),
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
                'room_number' => $c->room_number,
            ]),
            'subjects' => $subjects,
            'schedules' => $schedules,
            'filters' => [
                'exam_id' => $examId,
                'class_id' => $classId,
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'exam_id' => ['required', 'exists:exams,id'],
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'exam_date' => ['required', 'date'],
            'start_time' => ['required', 'string', 'max:10'],
            'end_time' => ['required', 'string', 'max:10'],
            'room_number' => ['nullable', 'string', 'max:50'],
            'seat_range' => ['nullable', 'string', 'max:80'],
            'invigilator_name' => ['nullable', 'string', 'max:120'],
            'instructions' => ['nullable', 'string', 'max:500'],
        ]);

        $schedule = ExamSchedule::query()->where([
            'exam_id' => $validated['exam_id'],
            'class_id' => $validated['class_id'],
            'subject_id' => $validated['subject_id'],
        ])->first() ?? new ExamSchedule;

        $schedule->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
        ])->save();

        ActivityLog::record(
            $request->user(),
            'saved exam schedule',
            "Exam #{$validated['exam_id']} / {$validated['exam_date']}",
            ExamSchedule::class,
            $schedule->id
        );

        return back()->with('flash.message', 'Exam schedule slot saved.');
    }

    public function destroy(Request $request, ExamSchedule $examSchedule): RedirectResponse
    {
        $id = $examSchedule->id;
        $examSchedule->delete();

        ActivityLog::record($request->user(), 'deleted exam schedule slot', "Slot #{$id}");

        return back()->with('flash.message', 'Exam schedule slot removed.');
    }

    public function seatPlan(Request $request): Response
    {
        $institution = Institution::current();
        $examId = $request->integer('exam_id');
        $classId = $request->integer('class_id');

        $exam = $examId
            ? Exam::query()->find($examId)
            : Exam::query()->where('institution_id', $institution->id)->orderByDesc('created_at')->first();

        $students = $this->buildSeatPlanStudents($institution->id, $classId);
        $template = DocumentTemplate::resolveForRequest(
            DocumentTemplate::TYPE_SEAT_PLAN,
            $request->integer('template_id') ?: null,
            $institution->id,
        );

        $schedules = $exam
            ? ExamSchedule::query()
                ->where('exam_id', $exam->id)
                ->when($classId, fn ($q) => $q->where('class_id', $classId))
                ->with(['subject:id,name_en,name_bn,code', 'schoolClass:id,class_level,section_name'])
                ->orderBy('exam_date')
                ->orderBy('start_time')
                ->get()
            : collect();

        return Inertia::render('Admin/Exams/SeatPlanPrint', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'exam' => $exam ? [
                'id' => $exam->id,
                'name_en' => $exam->name_en,
                'name_bn' => $exam->name_bn,
            ] : null,
            'students' => $students,
            'schedules' => $schedules->map(fn (ExamSchedule $s) => [
                'id' => $s->id,
                'exam_date' => $s->exam_date?->toDateString(),
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'subject_name' => $s->subject?->name_en,
                'subject_code' => $s->subject?->code,
                'room_number' => $s->room_number,
                'seat_range' => $s->seat_range,
                'invigilator_name' => $s->invigilator_name,
            ]),
        ]);
    }

    /**
     * @return \Illuminate\Support\Collection<int, array<string, mixed>>
     */
    protected function buildSeatPlanStudents(int $institutionId, ?int $classId, ?int $limit = null)
    {
        return Student::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->when($classId, fn ($q) => $q->where('class_id', $classId))
            ->with('class:id,class_level,section_name,room_number')
            ->orderBy('class_id')
            ->orderBy('roll_number')
            ->when($limit, fn ($q) => $q->limit($limit))
            ->get()
            ->map(function (Student $student, int $index) {
                $benchNo = (int) floor($index / 2) + 1;

                return [
                    'id' => $student->id,
                    'roll_number' => $student->roll_number,
                    'name_en' => $student->name_en,
                    'name_bn' => $student->name_bn,
                    'class_label' => $student->class
                        ? trim("{$student->class->class_level} - {$student->class->section_name}")
                        : '',
                    'room_number' => $student->class?->room_number ?: 'Hall 01',
                    'seat_label' => sprintf('B-%02d (%s)', $benchNo, $index % 2 === 0 ? 'Left' : 'Right'),
                ];
            });
    }
}
