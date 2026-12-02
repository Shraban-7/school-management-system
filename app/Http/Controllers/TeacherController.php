<?php

namespace App\Http\Controllers;

use App\Models\Institution;
use App\Models\Teacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function index(Request $request): Response
    {
        $teachers = Teacher::with('institution:id,name_en')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(15)
            ->through(fn ($teacher) => [
                'id' => $teacher->id,
                'name_en' => $teacher->name_en,
                'name_bn' => $teacher->name_bn,
                'designation' => $teacher->designation,
                'qualification' => $teacher->qualification,
                'subject_specialization' => $teacher->subject_specialization,
                'mobile' => $teacher->mobile,
                'email' => $teacher->email,
                'gender' => $teacher->gender,
                'photo' => $teacher->photoUrl(),
                'photo_url' => $teacher->photoUrl(),
                'is_active' => $teacher->is_active,
                'institution_name' => $teacher->institution->name_en ?? null,
                'joining_date' => $teacher->joining_date,
                'created_at' => $teacher->created_at,
            ]);

        return Inertia::render('Admin/Teachers/Index', [
            'teachers' => $teachers,
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Teachers/Create', [
            'genders' => ['Male', 'Female', 'Other'],
            'designations' => [
                'Principal',
                'Vice Principal',
                'Assistant Teacher',
                'Senior Teacher',
                'Lecturer',
                'Demonstrator',
                'IT Coordinator',
                'Librarian',
                'Clerk',
                'Accountant',
                'Peon',
                'Other',
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => 'required|string',
            'name_bn' => 'required|string',
            'designation' => 'required|string',
            'gender' => 'required|string|in:Male,Female,Other',
            'father_name' => 'nullable|string',
            'mother_name' => 'nullable|string',
            'date_of_birth' => 'nullable|date',
            'religion' => 'nullable|string',
            'mobile' => [
                'nullable',
                'string',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (filled($value) && ! \App\Helpers\BangladeshPhone::isValid((string) $value)) {
                        $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
                    }
                },
            ],
            'email' => 'nullable|email',
            'address_present' => 'nullable|string',
            'address_permanent' => 'nullable|string',
            'nid_number' => 'nullable|string|unique:teachers,nid_number',
            'biometric_id' => 'nullable|string|max:50',
            'mpo_index_no' => 'nullable|string|max:50',
            'ntrca_reg_no' => 'nullable|string|max:50',
            'pds_id' => 'nullable|string|max:50',
            'shift' => 'nullable|in:morning,day,general',
            'qualification' => 'nullable|string',
            'subject_specialization' => 'nullable|string',
            'joining_date' => 'nullable|date',
            'photo' => ['nullable', 'image', 'max:2048'],
            'is_active' => 'boolean',
        ]);

        $validated['institution_id'] = Institution::current()->id;
        $validated['shift'] = $validated['shift'] ?? 'general';
        unset($validated['photo']);

        if ($request->hasFile('photo')) {
            $validated['photo_path'] = $request->file('photo')->store('teachers/photos', 'public');
        }

        (new Teacher)->forceFill($validated)->save();

        return redirect()->route('admin.teachers.index')
            ->with('flash.message', 'Teacher created successfully.');
    }

    public function show(Teacher $teacher): Response
    {
        $teacher->load('institution');

        return Inertia::render('Admin/Teachers/Show', [
            'teacher' => [
                'id' => $teacher->id,
                'institution_id' => $teacher->institution_id,
                'institution_name' => $teacher->institution?->name_en,
                'name_en' => $teacher->name_en,
                'name_bn' => $teacher->name_bn,
                'photo_url' => $teacher->photoUrl(),
                'designation' => $teacher->designation,
                'shift' => $teacher->shift ?? 'general',
                'gender' => $teacher->gender,
                'father_name' => $teacher->father_name,
                'mother_name' => $teacher->mother_name,
                'date_of_birth' => $teacher->date_of_birth?->toDateString(),
                'religion' => $teacher->religion,
                'mobile' => $teacher->mobile,
                'email' => $teacher->email,
                'address_present' => $teacher->address_present,
                'address_permanent' => $teacher->address_permanent,
                'nid_number' => $teacher->nid_number,
                'biometric_id' => $teacher->biometric_id,
                'mpo_index_no' => $teacher->mpo_index_no,
                'ntrca_reg_no' => $teacher->ntrca_reg_no,
                'pds_id' => $teacher->pds_id,
                'qualification' => $teacher->qualification,
                'subject_specialization' => $teacher->subject_specialization,
                'joining_date' => $teacher->joining_date?->toDateString(),
                'is_active' => (bool) $teacher->is_active,
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function edit(Teacher $teacher): Response
    {
        $teacher->load('institution');

        return Inertia::render('Admin/Teachers/Edit', [
            'teacher' => [
                'id' => $teacher->id,
                'institution_id' => $teacher->institution_id,
                'name_en' => $teacher->name_en,
                'name_bn' => $teacher->name_bn,
                'photo_url' => $teacher->photoUrl(),
                'designation' => $teacher->designation,
                'shift' => $teacher->shift ?? 'general',
                'gender' => $teacher->gender,
                'father_name' => $teacher->father_name,
                'mother_name' => $teacher->mother_name,
                'date_of_birth' => $teacher->date_of_birth?->toDateString(),
                'religion' => $teacher->religion,
                'mobile' => $teacher->mobile,
                'email' => $teacher->email,
                'address_present' => $teacher->address_present,
                'address_permanent' => $teacher->address_permanent,
                'nid_number' => $teacher->nid_number,
                'biometric_id' => $teacher->biometric_id,
                'mpo_index_no' => $teacher->mpo_index_no,
                'ntrca_reg_no' => $teacher->ntrca_reg_no,
                'pds_id' => $teacher->pds_id,
                'qualification' => $teacher->qualification,
                'subject_specialization' => $teacher->subject_specialization,
                'joining_date' => $teacher->joining_date?->toDateString(),
                'is_active' => (bool) $teacher->is_active,
            ],
            'genders' => ['Male', 'Female', 'Other'],
            'designations' => [
                'Principal',
                'Vice Principal',
                'Assistant Teacher',
                'Senior Teacher',
                'Lecturer',
                'Demonstrator',
                'IT Coordinator',
                'Librarian',
                'Clerk',
                'Accountant',
                'Peon',
                'Other',
            ],
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function update(Request $request, Teacher $teacher): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => 'required|string',
            'name_bn' => 'required|string',
            'designation' => 'required|string',
            'gender' => 'required|string|in:Male,Female,Other',
            'father_name' => 'nullable|string',
            'mother_name' => 'nullable|string',
            'date_of_birth' => 'nullable|date',
            'religion' => 'nullable|string',
            'mobile' => [
                'nullable',
                'string',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (filled($value) && ! \App\Helpers\BangladeshPhone::isValid((string) $value)) {
                        $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
                    }
                },
            ],
            'email' => 'nullable|email',
            'address_present' => 'nullable|string',
            'address_permanent' => 'nullable|string',
            'nid_number' => 'nullable|string|unique:teachers,nid_number,' . $teacher->id,
            'biometric_id' => 'nullable|string|max:50',
            'mpo_index_no' => 'nullable|string|max:50',
            'ntrca_reg_no' => 'nullable|string|max:50',
            'pds_id' => 'nullable|string|max:50',
            'shift' => 'nullable|in:morning,day,general',
            'qualification' => 'nullable|string',
            'subject_specialization' => 'nullable|string',
            'joining_date' => 'nullable|date',
            'photo' => ['nullable', 'image', 'max:2048'],
            'is_active' => 'boolean',
        ]);

        $validated['institution_id'] = Institution::current()->id;
        $validated['shift'] = $validated['shift'] ?? 'general';
        unset($validated['photo']);

        if ($request->hasFile('photo')) {
            if ($teacher->photo_path && Storage::disk('public')->exists($teacher->photo_path)) {
                Storage::disk('public')->delete($teacher->photo_path);
            }
            $validated['photo_path'] = $request->file('photo')->store('teachers/photos', 'public');
        } elseif ($request->boolean('remove_photo') && $teacher->photo_path) {
            if (Storage::disk('public')->exists($teacher->photo_path)) {
                Storage::disk('public')->delete($teacher->photo_path);
            }
            $validated['photo_path'] = null;
        }

        $teacher->forceFill($validated)->save();

        return redirect()->route('admin.teachers.index')
            ->with('flash.message', 'Teacher updated successfully.');
    }

    public function destroy(Teacher $teacher): RedirectResponse
    {
        $teacher->delete();

        return redirect()->route('admin.teachers.index')
            ->with('flash.message', 'Teacher deleted successfully.');
    }
}
