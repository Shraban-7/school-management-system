<?php

namespace App\Http\Controllers;

use App\Models\AcademicSession;
use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\ClassRoutine;
use App\Models\DocumentTemplate;
use App\Models\Institution;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClassRoutineController extends Controller
{
    public function index(Request $request): Response
    {
        $institution = Institution::current();
        $classes = ClassesAndSection::query()
            ->where('institution_id', $institution->id)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name', 'shift', 'room_number']);

        $classId = $request->integer('class_id') ?: $classes->first()?->id;

        $routines = $classId
            ? ClassRoutine::query()
                ->where('institution_id', $institution->id)
                ->where('class_id', $classId)
                ->with(['subject:id,name_en,name_bn,code', 'teacher:id,name_en,name_bn'])
                ->orderBy('period_number')
                ->get()
                ->map(fn (ClassRoutine $r) => $this->serializeRoutine($r))
            : collect();

        $subjects = Subject::query()
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->orderBy('class_level')
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'name_bn', 'code', 'class_level']);

        $teachers = Teacher::query()
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'designation', 'shift']);

        $sessions = AcademicSession::query()->orderByDesc('is_active')->orderByDesc('session_name')->get(['id', 'session_name', 'is_active']);

        $userRole = $request->user()?->role?->value ?? 'admin';
        $routineTemplates = DocumentTemplate::templatesFor(DocumentTemplate::TYPE_CLASS_ROUTINE, $institution->id);
        $template = DocumentTemplate::resolveForRequest(
            DocumentTemplate::TYPE_CLASS_ROUTINE,
            $request->integer('template_id') ?: null,
            $institution->id,
        );

        return Inertia::render('Admin/Routines/Index', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'routineTemplates' => $routineTemplates,
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
                'shift' => $c->shift ?? 'general',
                'room_number' => $c->room_number,
            ]),
            'selectedClassId' => $classId,
            'routines' => $routines,
            'subjects' => $subjects,
            'teachers' => $teachers,
            'sessions' => $sessions,
            'weekDays' => ClassRoutine::weekDays(),
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'session_id' => ['nullable', 'exists:academic_sessions,id'],
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'day_of_week' => ['required', 'in:sunday,monday,tuesday,wednesday,thursday,saturday'],
            'period_number' => ['required', 'integer', 'min:1', 'max:12'],
            'start_time' => ['required', 'string', 'max:10'],
            'end_time' => ['required', 'string', 'max:10'],
            'room_number' => ['nullable', 'string', 'max:40'],
            'shift' => ['nullable', 'in:morning,day,general'],
            'is_break' => ['boolean'],
            'break_label' => ['nullable', 'string', 'max:60'],
        ]);

        $isBreak = $request->boolean('is_break');

        if (! $isBreak && empty($validated['subject_id'])) {
            return back()->withErrors(['subject_id' => 'Please choose a subject or mark this period as Tiffin / Break.']);
        }

        // Prevent teacher double-booking in the same day & period across different classes
        if (! $isBreak && ! empty($validated['teacher_id'])) {
            $teacherConflict = ClassRoutine::query()
                ->where('institution_id', $institutionId)
                ->where('day_of_week', $validated['day_of_week'])
                ->where('period_number', $validated['period_number'])
                ->where('teacher_id', $validated['teacher_id'])
                ->where('class_id', '!=', $validated['class_id'])
                ->with('schoolClass:id,class_level,section_name')
                ->first();

            if ($teacherConflict) {
                $conflictClass = $teacherConflict->schoolClass
                    ? trim("{$teacherConflict->schoolClass->class_level} - {$teacherConflict->schoolClass->section_name}")
                    : 'another class';

                return back()->withErrors([
                    'teacher_id' => "Schedule clash: this teacher is already assigned to {$conflictClass} during {$validated['day_of_week']} Period {$validated['period_number']}.",
                ]);
            }
        }

        // Prevent room double-booking if room_number is provided
        if (! $isBreak && filled($validated['room_number'] ?? null)) {
            $roomConflict = ClassRoutine::query()
                ->where('institution_id', $institutionId)
                ->where('day_of_week', $validated['day_of_week'])
                ->where('period_number', $validated['period_number'])
                ->where('room_number', $validated['room_number'])
                ->where('class_id', '!=', $validated['class_id'])
                ->with('schoolClass:id,class_level,section_name')
                ->first();

            if ($roomConflict) {
                $conflictClass = $roomConflict->schoolClass
                    ? trim("{$roomConflict->schoolClass->class_level} - {$roomConflict->schoolClass->section_name}")
                    : 'another class';

                return back()->withErrors([
                    'room_number' => "Room clash: room {$validated['room_number']} is already occupied by {$conflictClass} in Period {$validated['period_number']}.",
                ]);
            }
        }

        $routine = ClassRoutine::query()->where([
            'institution_id' => $institutionId,
            'class_id' => $validated['class_id'],
            'day_of_week' => $validated['day_of_week'],
            'period_number' => $validated['period_number'],
        ])->first() ?? new ClassRoutine;

        $routine->forceFill([
            'institution_id' => $institutionId,
            'session_id' => $validated['session_id'] ?? AcademicSession::where('is_active', true)->value('id'),
            'class_id' => $validated['class_id'],
            'subject_id' => $isBreak ? null : ($validated['subject_id'] ?? null),
            'teacher_id' => $isBreak ? null : ($validated['teacher_id'] ?? null),
            'day_of_week' => $validated['day_of_week'],
            'period_number' => $validated['period_number'],
            'start_time' => $validated['start_time'],
            'end_time' => $validated['end_time'],
            'room_number' => $validated['room_number'] ?? null,
            'shift' => $validated['shift'] ?? 'morning',
            'is_break' => $isBreak,
            'break_label' => $isBreak ? ($validated['break_label'] ?: 'Tiffin Break') : null,
        ])->save();

        ActivityLog::record(
            $request->user(),
            'updated class routine slot',
            "{$validated['day_of_week']} Period {$validated['period_number']}",
            ClassRoutine::class,
            $routine->id
        );

        return back()->with('flash.message', 'Class routine period saved.');
    }

    public function destroy(Request $request, ClassRoutine $routine): RedirectResponse
    {
        $routine->delete();
        ActivityLog::record($request->user(), 'removed routine slot', "Period #{$routine->period_number}");

        return back()->with('flash.message', 'Routine period removed.');
    }

    public function teacherRoutine(Request $request): Response
    {
        $user = $request->user();
        $institution = Institution::current();
        $teacher = Teacher::query()->where('user_id', $user->id)->first();

        $routines = $teacher
            ? ClassRoutine::query()
                ->where('institution_id', $institution->id)
                ->where('teacher_id', $teacher->id)
                ->with(['subject:id,name_en,name_bn,code', 'schoolClass:id,class_level,section_name,room_number'])
                ->orderBy('period_number')
                ->get()
                ->map(fn (ClassRoutine $r) => $this->serializeRoutine($r))
            : collect();

        return Inertia::render('Routines/View', [
            'school' => $institution->toPublicArray(),
            'template' => DocumentTemplate::resolveForRequest(DocumentTemplate::TYPE_CLASS_ROUTINE, null, $institution->id),
            'title' => 'My Teaching Routine (Sun - Thu)',
            'subtitle' => $teacher ? "{$teacher->name_en} ({$teacher->designation})" : $user->name,
            'routines' => $routines,
            'weekDays' => ClassRoutine::weekDays(),
            'sidebar' => app(DashboardController::class)->fullSidebar($user->role?->value ?? 'teacher'),
        ]);
    }

    public function studentRoutine(Request $request): Response
    {
        $user = $request->user();
        $institution = Institution::current();
        $student = Student::query()->where('user_id', $user->id)->with('class')->first();

        $routines = $student?->class_id
            ? ClassRoutine::query()
                ->where('institution_id', $institution->id)
                ->where('class_id', $student->class_id)
                ->with(['subject:id,name_en,name_bn,code', 'teacher:id,name_en,name_bn'])
                ->orderBy('period_number')
                ->get()
                ->map(fn (ClassRoutine $r) => $this->serializeRoutine($r))
            : collect();

        $classLabel = $student?->class ? trim("{$student->class->class_level} - {$student->class->section_name}") : 'Unassigned';

        return Inertia::render('Routines/View', [
            'school' => $institution->toPublicArray(),
            'template' => DocumentTemplate::resolveForRequest(DocumentTemplate::TYPE_CLASS_ROUTINE, null, $institution->id),
            'title' => 'Class Routine',
            'subtitle' => "{$student?->name_en} • {$classLabel}",
            'routines' => $routines,
            'weekDays' => ClassRoutine::weekDays(),
            'sidebar' => app(DashboardController::class)->studentSidebar(),
        ]);
    }

    public function parentRoutine(Request $request): Response
    {
        $user = $request->user();
        $institution = Institution::current();
        $children = $user->children()->with('class')->get();
        $selectedChildId = $request->integer('student_id') ?: $children->first()?->id;
        $child = $children->firstWhere('id', $selectedChildId) ?? $children->first();

        $routines = $child?->class_id
            ? ClassRoutine::query()
                ->where('institution_id', $institution->id)
                ->where('class_id', $child->class_id)
                ->with(['subject:id,name_en,name_bn,code', 'teacher:id,name_en,name_bn'])
                ->orderBy('period_number')
                ->get()
                ->map(fn (ClassRoutine $r) => $this->serializeRoutine($r))
            : collect();

        return Inertia::render('Routines/View', [
            'school' => $institution->toPublicArray(),
            'template' => DocumentTemplate::resolveForRequest(DocumentTemplate::TYPE_CLASS_ROUTINE, null, $institution->id),
            'title' => 'Child Class Routine',
            'subtitle' => $child ? "{$child->name_en} ({$child->class?->class_level} {$child->class?->section_name})" : 'No linked student',
            'children' => $children->map(fn (Student $c) => [
                'id' => $c->id,
                'name_en' => $c->name_en,
                'class_label' => $c->class ? trim("{$c->class->class_level} - {$c->class->section_name}") : '',
            ]),
            'selectedChildId' => $child?->id,
            'routines' => $routines,
            'weekDays' => ClassRoutine::weekDays(),
            'sidebar' => app(DashboardController::class)->parentSidebar(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function serializeRoutine(ClassRoutine $r): array
    {
        return [
            'id' => $r->id,
            'class_id' => $r->class_id,
            'class_label' => $r->relationLoaded('schoolClass') && $r->schoolClass
                ? trim("{$r->schoolClass->class_level} - {$r->schoolClass->section_name}")
                : null,
            'subject_id' => $r->subject_id,
            'subject_name' => $r->subject?->name_en,
            'subject_name_bn' => $r->subject?->name_bn,
            'subject_code' => $r->subject?->code,
            'teacher_id' => $r->teacher_id,
            'teacher_name' => $r->teacher?->name_en,
            'day_of_week' => $r->day_of_week,
            'period_number' => $r->period_number,
            'start_time' => $r->start_time,
            'end_time' => $r->end_time,
            'room_number' => $r->room_number,
            'shift' => $r->shift,
            'is_break' => (bool) $r->is_break,
            'break_label' => $r->break_label,
        ];
    }
}
