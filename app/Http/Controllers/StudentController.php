<?php

namespace App\Http\Controllers;

use App\Models\AcademicSession;
use App\Models\ClassesAndSection;
use App\Models\Institution;
use App\Models\Student;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    public function index(Request $request): Response
    {
        $students = Student::query()
            ->with('institution:id,name_en', 'academicSession:id,session_name', 'class:id,class_level,section_name')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(15)
            ->through(fn (Student $s) => [
                'id' => $s->id,
                'name_en' => $s->name_en,
                'name_bn' => $s->name_bn,
                'roll_number' => $s->roll_number,
                'gender' => $s->gender,
                'class_name' => $s->class?->class_level,
                'section_name' => $s->class?->section_name,
                'session_name' => $s->academicSession?->session_name,
                'institution_name' => $s->institution?->name_en,
                'photo' => $s->photoUrl(),
                'photo_url' => $s->photoUrl(),
                'is_active' => (bool) $s->is_active,
                'created_at' => $s->created_at?->toDateString(),
            ]);

        return Inertia::render('Admin/Students/Index', [
            'students' => $students,
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function create(): Response
    {
        $sessions = AcademicSession::query()
            ->select('id', 'session_name')
            ->orderBy('session_name')
            ->get()
            ->map(fn (AcademicSession $s) => ['value' => $s->id, 'label' => $s->session_name]);

        $classes = ClassesAndSection::query()
            ->select('id', 'class_level', 'section_name')
            ->get()
            ->map(fn (ClassesAndSection $c) => [
                'value' => $c->id,
                'label' => "{$c->class_level} - {$c->section_name}",
            ]);

        return Inertia::render('Admin/Students/Create', [
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'sessions' => $sessions,
            'classes' => $classes,
            'genders' => ['Male', 'Female', 'Other'],
            'bloodGroups' => ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
            'religions' => ['Islam', 'Hinduism', 'Buddhism', 'Christianity', 'Other'],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $sessionId = (int) $request->input('session_id');
        $classId = (int) $request->input('class_id');

        $phoneRule = fn (): \Closure => function (string $attribute, mixed $value, \Closure $fail): void {
            if (filled($value) && ! \App\Helpers\BangladeshPhone::isValid((string) $value)) {
                $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
            }
        };

        $validated = $request->validate([
            'name_en' => ['required', 'string', 'max:255'],
            'name_bn' => ['required', 'string'],
            'gender' => ['required', 'in:male,female,other'],
            'session_id' => ['required', 'exists:academic_sessions,id'],
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'roll_number' => [
                'required',
                'string',
                'max:20',
                \Illuminate\Validation\Rule::unique('students', 'roll_number')
                    ->where(fn ($q) => $q
                        ->where('institution_id', $institutionId)
                        ->where('session_id', $sessionId)
                        ->where('class_id', $classId)),
            ],
            'date_of_birth' => ['nullable', 'date'],
            'blood_group' => ['nullable', 'string'],
            'religion' => ['nullable', 'string'],
            'nationality' => ['nullable', 'string'],
            'birth_certificate_number' => ['nullable', 'string'],
            'father_name_en' => ['nullable', 'string'],
            'father_name_bn' => ['nullable', 'string'],
            'father_nid' => ['nullable', 'string'],
            'father_phone' => ['nullable', 'string', $phoneRule()],
            'father_occupation' => ['nullable', 'string'],
            'mother_name_en' => ['nullable', 'string'],
            'mother_name_bn' => ['nullable', 'string'],
            'mother_nid' => ['nullable', 'string'],
            'mother_phone' => ['nullable', 'string', $phoneRule()],
            'mother_occupation' => ['nullable', 'string'],
            'guardian_name' => ['nullable', 'string'],
            'guardian_relation' => ['nullable', 'string'],
            'guardian_phone' => ['nullable', 'string', $phoneRule()],
            'guardian_address' => ['nullable', 'string'],
            'present_address' => ['nullable', 'string'],
            'permanent_address' => ['nullable', 'string'],
            'previous_school' => ['nullable', 'string'],
            'previous_class' => ['nullable', 'string'],
            'previous_gpa' => ['nullable', 'numeric', 'min:0', 'max:5'],
            'academic_year' => ['nullable', 'string'],
            'student_uid' => ['nullable', 'string', 'max:40'],
            'board_roll' => ['nullable', 'string', 'max:40'],
            'board_registration_no' => ['nullable', 'string', 'max:40'],
            'stipend_eligible' => ['boolean'],
            'photo' => ['nullable', 'image', 'max:2048'],
            'is_active' => ['boolean'],
        ]);

        $validated['institution_id'] = $institutionId;
        unset($validated['photo']);

        if ($request->hasFile('photo')) {
            $validated['photo_path'] = $request->file('photo')->store('students/photos', 'public');
        }

        $student = new Student;
        $student->forceFill($validated)->save();

        if (! filled($student->student_uid)) {
            $student->forceFill([
                'student_uid' => sprintf('STU-%s-%04d', now()->format('Y'), $student->id),
            ])->save();
        }

        return to_route('admin.students.index')
            ->with('flash.message', 'Student created successfully.');
    }

    public function show(Student $student): Response
    {
        $student->load('institution', 'academicSession', 'class');

        return Inertia::render('Admin/Students/Show', [
            'student' => [
                'id' => $student->id,
                'institution_id' => $student->institution_id,
                'user_id' => $student->user_id,
                'session_id' => $student->session_id,
                'class_id' => $student->class_id,
                'roll_number' => $student->roll_number,
                'student_uid' => $student->student_uid ?: sprintf('STU-%s-%04d', now()->format('Y'), $student->id),
                'photo_url' => $student->photoUrl(),
                'board_roll' => $student->board_roll,
                'board_registration_no' => $student->board_registration_no,
                'stipend_eligible' => (bool) $student->stipend_eligible,
                'name_en' => $student->name_en,
                'name_bn' => $student->name_bn,
                'date_of_birth' => $student->date_of_birth?->toDateString(),
                'gender' => $student->gender,
                'blood_group' => $student->blood_group,
                'religion' => $student->religion,
                'nationality' => $student->nationality,
                'birth_certificate_number' => $student->birth_certificate_number,
                'father_name_en' => $student->father_name_en,
                'father_name_bn' => $student->father_name_bn,
                'father_nid' => $student->father_nid,
                'father_phone' => $student->father_phone,
                'father_occupation' => $student->father_occupation,
                'mother_name_en' => $student->mother_name_en,
                'mother_name_bn' => $student->mother_name_bn,
                'mother_nid' => $student->mother_nid,
                'mother_phone' => $student->mother_phone,
                'mother_occupation' => $student->mother_occupation,
                'guardian_name' => $student->guardian_name,
                'guardian_relation' => $student->guardian_relation,
                'guardian_phone' => $student->guardian_phone,
                'guardian_address' => $student->guardian_address,
                'present_address' => $student->present_address,
                'permanent_address' => $student->permanent_address,
                'previous_school' => $student->previous_school,
                'previous_class' => $student->previous_class,
                'previous_gpa' => $student->previous_gpa,
                'academic_year' => $student->academic_year,
                'is_active' => (bool) $student->is_active,
                'created_at' => $student->created_at?->toDateTimeString(),
                'updated_at' => $student->updated_at?->toDateTimeString(),
                'institution_name' => $student->institution?->name_en,
                'session_name' => $student->academicSession?->session_name,
                'class_level' => $student->class?->class_level,
                'class_section' => $student->class?->section_name,
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function edit(Student $student): Response
    {
        $student->load('institution', 'academicSession', 'class');

        $sessions = AcademicSession::query()
            ->select('id', 'session_name')
            ->orderBy('session_name')
            ->get()
            ->map(fn (AcademicSession $s) => ['value' => $s->id, 'label' => $s->session_name]);

        $classes = ClassesAndSection::query()
            ->select('id', 'class_level', 'section_name')
            ->get()
            ->map(fn (ClassesAndSection $c) => [
                'value' => $c->id,
                'label' => "{$c->class_level} - {$c->section_name}",
            ]);

        return Inertia::render('Admin/Students/Edit', [
            'student' => [
                'id' => $student->id,
                'institution_id' => $student->institution_id,
                'user_id' => $student->user_id,
                'session_id' => $student->session_id,
                'class_id' => $student->class_id,
                'roll_number' => $student->roll_number,
                'student_uid' => $student->student_uid,
                'photo_url' => $student->photoUrl(),
                'board_roll' => $student->board_roll,
                'board_registration_no' => $student->board_registration_no,
                'stipend_eligible' => (bool) $student->stipend_eligible,
                'name_en' => $student->name_en,
                'name_bn' => $student->name_bn,
                'date_of_birth' => $student->date_of_birth?->toDateString(),
                'gender' => $student->gender,
                'blood_group' => $student->blood_group,
                'religion' => $student->religion,
                'nationality' => $student->nationality,
                'birth_certificate_number' => $student->birth_certificate_number,
                'father_name_en' => $student->father_name_en,
                'father_name_bn' => $student->father_name_bn,
                'father_nid' => $student->father_nid,
                'father_phone' => $student->father_phone,
                'father_occupation' => $student->father_occupation,
                'mother_name_en' => $student->mother_name_en,
                'mother_name_bn' => $student->mother_name_bn,
                'mother_nid' => $student->mother_nid,
                'mother_phone' => $student->mother_phone,
                'mother_occupation' => $student->mother_occupation,
                'guardian_name' => $student->guardian_name,
                'guardian_relation' => $student->guardian_relation,
                'guardian_phone' => $student->guardian_phone,
                'guardian_address' => $student->guardian_address,
                'present_address' => $student->present_address,
                'permanent_address' => $student->permanent_address,
                'previous_school' => $student->previous_school,
                'previous_class' => $student->previous_class,
                'previous_gpa' => $student->previous_gpa,
                'academic_year' => $student->academic_year,
                'is_active' => (bool) $student->is_active,
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
            'sessions' => $sessions,
            'classes' => $classes,
            'genders' => ['Male', 'Female', 'Other'],
            'bloodGroups' => ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
            'religions' => ['Islam', 'Hinduism', 'Buddhism', 'Christianity', 'Other'],
        ]);
    }

    public function update(Request $request, Student $student): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $sessionId = (int) $request->input('session_id', $student->session_id);
        $classId = (int) $request->input('class_id', $student->class_id);

        $phoneRule = fn (): \Closure => function (string $attribute, mixed $value, \Closure $fail): void {
            if (filled($value) && ! \App\Helpers\BangladeshPhone::isValid((string) $value)) {
                $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
            }
        };

        $validated = $request->validate([
            'name_en' => ['required', 'string', 'max:255'],
            'name_bn' => ['required', 'string'],
            'gender' => ['required', 'in:male,female,other'],
            'session_id' => ['required', 'exists:academic_sessions,id'],
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'roll_number' => [
                'required',
                'string',
                'max:20',
                \Illuminate\Validation\Rule::unique('students', 'roll_number')
                    ->where(fn ($q) => $q
                        ->where('institution_id', $institutionId)
                        ->where('session_id', $sessionId)
                        ->where('class_id', $classId))
                    ->ignore($student->id),
            ],
            'date_of_birth' => ['nullable', 'date'],
            'blood_group' => ['nullable', 'string'],
            'religion' => ['nullable', 'string'],
            'nationality' => ['nullable', 'string'],
            'birth_certificate_number' => ['nullable', 'string'],
            'father_name_en' => ['nullable', 'string'],
            'father_name_bn' => ['nullable', 'string'],
            'father_nid' => ['nullable', 'string'],
            'father_phone' => ['nullable', 'string', $phoneRule()],
            'father_occupation' => ['nullable', 'string'],
            'mother_name_en' => ['nullable', 'string'],
            'mother_name_bn' => ['nullable', 'string'],
            'mother_nid' => ['nullable', 'string'],
            'mother_phone' => ['nullable', 'string', $phoneRule()],
            'mother_occupation' => ['nullable', 'string'],
            'guardian_name' => ['nullable', 'string'],
            'guardian_relation' => ['nullable', 'string'],
            'guardian_phone' => ['nullable', 'string', $phoneRule()],
            'guardian_address' => ['nullable', 'string'],
            'present_address' => ['nullable', 'string'],
            'permanent_address' => ['nullable', 'string'],
            'previous_school' => ['nullable', 'string'],
            'previous_class' => ['nullable', 'string'],
            'previous_gpa' => ['nullable', 'numeric', 'min:0', 'max:5'],
            'academic_year' => ['nullable', 'string'],
            'student_uid' => ['nullable', 'string', 'max:40'],
            'board_roll' => ['nullable', 'string', 'max:40'],
            'board_registration_no' => ['nullable', 'string', 'max:40'],
            'stipend_eligible' => ['boolean'],
            'photo' => ['nullable', 'image', 'max:2048'],
            'is_active' => ['boolean'],
        ]);

        $validated['institution_id'] = $institutionId;
        unset($validated['photo']);

        if ($request->hasFile('photo')) {
            if ($student->photo_path && \Illuminate\Support\Facades\Storage::disk('public')->exists($student->photo_path)) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($student->photo_path);
            }
            $validated['photo_path'] = $request->file('photo')->store('students/photos', 'public');
        } elseif ($request->boolean('remove_photo') && $student->photo_path) {
            if (\Illuminate\Support\Facades\Storage::disk('public')->exists($student->photo_path)) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($student->photo_path);
            }
            $validated['photo_path'] = null;
        }

        $student->forceFill($validated)->save();

        return to_route('admin.students.index')
            ->with('flash.message', 'Student updated successfully.');
    }

    public function destroy(Student $student): RedirectResponse
    {
        $student->delete();

        return to_route('admin.students.index')
            ->with('flash.message', 'Student deleted successfully.');
    }
}
