<?php

namespace App\Http\Controllers;

use App\Enums\FeeType;
use App\Models\AcademicSession;
use App\Models\AdmissionApplication;
use App\Models\ClassesAndSection;
use App\Models\FeeStructure;
use App\Models\Institution;
use App\Models\Student;
use App\Services\PdfService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdmissionController extends Controller
{
    public function index(Request $request): Response
    {
        $institution = Institution::current();

        $query = AdmissionApplication::query()
            ->where('institution_id', $institution->id)
            ->with(['academicSession:id,session_name', 'targetClass:id,class_level,section_name', 'reviewer:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        if ($status = $request->string('status')->toString()) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($search = trim($request->string('search')->toString())) {
            $query->where(function ($q) use ($search) {
                $q->where('application_no', 'like', "%{$search}%")
                    ->orWhere('applicant_name_en', 'like', "%{$search}%")
                    ->orWhere('applicant_name_bn', 'like', "%{$search}%")
                    ->orWhere('guardian_phone', 'like', "%{$search}%")
                    ->orWhere('father_phone', 'like', "%{$search}%")
                    ->orWhere('applying_for_class', 'like', "%{$search}%");
            });
        }

        $applications = $query->paginate(20)->withQueryString()->through(
            fn (AdmissionApplication $app) => $app->toDisplayArray()
        );

        $allCounts = AdmissionApplication::query()
            ->where('institution_id', $institution->id)
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END) as under_review,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN status = 'enrolled' THEN 1 ELSE 0 END) as enrolled,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN fee_paid = 1 THEN 1 ELSE 0 END) as fee_paid_count
            ")
            ->first();

        $sessions = AcademicSession::query()
            ->select('id', 'session_name', 'is_active')
            ->orderByDesc('is_active')
            ->orderByDesc('session_name')
            ->get()
            ->map(fn (AcademicSession $s) => [
                'id' => $s->id,
                'name' => $s->session_name,
                'is_active' => (bool) $s->is_active,
            ]);

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institution->id)
            ->select('id', 'class_level', 'section_name', 'version')
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get()
            ->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'class_level' => $c->class_level,
                'section_name' => $c->section_name,
                'version' => $c->version,
                'label' => "{$c->class_level} - {$c->section_name}",
            ]);

        $admissionFees = FeeStructure::query()
            ->where('institution_id', $institution->id)
            ->where('fee_type', FeeType::ADMISSION->value)
            ->where('is_active', true)
            ->with('class:id,class_level,section_name')
            ->get()
            ->map(fn (FeeStructure $f) => [
                'id' => $f->id,
                'name' => app()->getLocale() === 'bn' && $f->name_bn ? $f->name_bn : $f->name_en,
                'class_label' => $f->class
                    ? "{$f->class->class_level} - {$f->class->section_name}"
                    : 'All Classes',
                'amount' => (float) $f->amount,
            ]);

        return Inertia::render('Admin/Admissions/Index', [
            'applications' => $applications,
            'filters' => [
                'status' => $request->string('status', 'all')->toString(),
                'search' => $request->string('search', '')->toString(),
            ],
            'stats' => [
                'total' => (int) ($allCounts->total ?? 0),
                'pending' => (int) ($allCounts->pending ?? 0),
                'under_review' => (int) ($allCounts->under_review ?? 0),
                'approved' => (int) ($allCounts->approved ?? 0),
                'enrolled' => (int) ($allCounts->enrolled ?? 0),
                'rejected' => (int) ($allCounts->rejected ?? 0),
                'fee_paid_count' => (int) ($allCounts->fee_paid_count ?? 0),
            ],
            'school' => [
                ...$institution->toPublicArray(),
                'admission_info' => $institution->admission_info,
                'admission_guidelines' => $institution->admission_guidelines,
            ],
            'sessions' => $sessions,
            'classes' => $classes,
            'admissionFees' => $admissionFees,
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Admissions/Form', [
            'application' => null,
            ...$this->formSharedProps(),
        ]);
    }

    public function edit(AdmissionApplication $admission): Response
    {
        $admission->load(['academicSession:id,session_name', 'targetClass:id,class_level,section_name']);

        return Inertia::render('Admin/Admissions/Form', [
            'application' => $admission->toDisplayArray(),
            ...$this->formSharedProps(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formSharedProps(): array
    {
        $institution = Institution::current();

        $sessions = AcademicSession::query()
            ->select('id', 'session_name', 'is_active')
            ->orderByDesc('is_active')
            ->orderByDesc('session_name')
            ->get()
            ->map(fn (AcademicSession $s) => [
                'id' => $s->id,
                'name' => $s->session_name,
                'is_active' => (bool) $s->is_active,
            ]);

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institution->id)
            ->select('id', 'class_level', 'section_name', 'version')
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get()
            ->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'class_level' => $c->class_level,
                'section_name' => $c->section_name,
                'version' => $c->version,
                'label' => "{$c->class_level} - {$c->section_name}",
            ]);

        return [
            'sessions' => $sessions,
            'classes' => $classes,
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
            'sidebar' => app(DashboardController::class)->adminSidebar(),
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $institution = Institution::current();
        $validated = $this->validatePayload($request);

        unset($validated['photo'], $validated['remove_photo']);

        if ($request->hasFile('photo')) {
            $validated['photo_path'] = $request->file('photo')->store('admissions/photos', 'public');
        }

        $validated['institution_id'] = $institution->id;
        $validated['application_no'] = $this->generateApplicationNo();
        $validated['fee_paid'] = $request->boolean('fee_paid');
        $validated['admission_fee_amount'] = $validated['admission_fee_amount'] ?? 0;
        $validated['status'] = $validated['status'] ?? 'pending';
        $validated['version'] = $validated['version'] ?? 'Bangla';
        $validated['shift'] = $validated['shift'] ?? 'Morning';
        $validated['nationality'] = $validated['nationality'] ?? 'Bangladeshi';

        if (in_array($validated['status'], ['approved', 'rejected', 'under_review'], true)) {
            $validated['reviewed_by'] = $request->user()?->id;
            $validated['reviewed_at'] = now();
        }

        (new AdmissionApplication)->forceFill($validated)->save();

        return redirect()->route('admin.admissions.index')
            ->with('flash.message', 'Admission application created successfully.');
    }

    public function update(Request $request, AdmissionApplication $admission): RedirectResponse
    {
        $validated = $this->validatePayload($request);

        unset($validated['photo'], $validated['remove_photo']);

        if ($request->hasFile('photo')) {
            if ($admission->photo_path && Storage::disk('public')->exists($admission->photo_path)) {
                Storage::disk('public')->delete($admission->photo_path);
            }
            $validated['photo_path'] = $request->file('photo')->store('admissions/photos', 'public');
        } elseif ($request->boolean('remove_photo') && $admission->photo_path) {
            if (Storage::disk('public')->exists($admission->photo_path)) {
                Storage::disk('public')->delete($admission->photo_path);
            }
            $validated['photo_path'] = null;
        }

        $validated['fee_paid'] = $request->boolean('fee_paid');

        if (isset($validated['status']) && $validated['status'] !== $admission->status) {
            $validated['reviewed_by'] = $request->user()?->id;
            $validated['reviewed_at'] = now();
        }

        $admission->forceFill($validated)->save();

        return redirect()->route('admin.admissions.index')
            ->with('flash.message', 'Admission application updated successfully.');
    }

    public function destroy(AdmissionApplication $admission): RedirectResponse
    {
        if ($admission->photo_path && Storage::disk('public')->exists($admission->photo_path)) {
            Storage::disk('public')->delete($admission->photo_path);
        }

        $admission->delete();

        return redirect()->route('admin.admissions.index')
            ->with('flash.message', 'Admission application deleted.');
    }

    public function enroll(Request $request, AdmissionApplication $admission): RedirectResponse
    {
        if ($admission->enrolled_student_id) {
            return redirect()->route('admin.admissions.index')
                ->with('flash.error', 'This applicant has already been enrolled as a student.');
        }

        $institution = Institution::current();

        $validated = $request->validate([
            'session_id' => ['required', 'exists:academic_sessions,id'],
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'roll_number' => [
                'required',
                'string',
                'max:20',
                Rule::unique('students', 'roll_number')
                    ->where(fn ($q) => $q
                        ->where('institution_id', $institution->id)
                        ->where('session_id', (int) $request->input('session_id'))
                        ->where('class_id', (int) $request->input('class_id'))),
            ],
        ]);

        $studentPhotoPath = null;
        if ($admission->photo_path && Storage::disk('public')->exists($admission->photo_path)) {
            $ext = pathinfo($admission->photo_path, PATHINFO_EXTENSION) ?: 'jpg';
            $targetPath = 'students/photos/enrolled_'.$admission->id.'_'.time().'.'.$ext;
            Storage::disk('public')->copy($admission->photo_path, $targetPath);
            $studentPhotoPath = $targetPath;
        }

        $student = new Student;
        $student->forceFill([
            'institution_id' => $institution->id,
            'session_id' => (int) $validated['session_id'],
            'class_id' => (int) $validated['class_id'],
            'roll_number' => $validated['roll_number'],
            'name_en' => $admission->applicant_name_en,
            'name_bn' => $admission->applicant_name_bn ?: $admission->applicant_name_en,
            'photo_path' => $studentPhotoPath,
            'date_of_birth' => $admission->date_of_birth,
            'gender' => strtolower($admission->gender ?: 'male'),
            'blood_group' => $admission->blood_group,
            'religion' => $admission->religion,
            'nationality' => $admission->nationality ?: 'Bangladeshi',
            'birth_certificate_number' => $admission->birth_certificate_number,
            'father_name_en' => $admission->father_name_en,
            'father_name_bn' => $admission->father_name_bn,
            'father_nid' => $admission->father_nid,
            'father_phone' => $admission->father_phone,
            'father_occupation' => $admission->father_occupation,
            'mother_name_en' => $admission->mother_name_en,
            'mother_name_bn' => $admission->mother_name_bn,
            'mother_nid' => $admission->mother_nid,
            'mother_phone' => $admission->mother_phone,
            'mother_occupation' => $admission->mother_occupation,
            'guardian_name' => $admission->guardian_name,
            'guardian_relation' => $admission->guardian_relation,
            'guardian_phone' => $admission->guardian_phone,
            'guardian_address' => $admission->guardian_address,
            'present_address' => $admission->present_address,
            'permanent_address' => $admission->permanent_address,
            'previous_school' => $admission->previous_school,
            'previous_class' => $admission->previous_class,
            'previous_gpa' => $admission->previous_gpa,
            'is_active' => true,
        ])->save();

        $student->forceFill([
            'student_uid' => sprintf('STU-%s-%04d', now()->format('Y'), $student->id),
        ])->save();

        $admission->forceFill([
            'session_id' => (int) $validated['session_id'],
            'class_id' => (int) $validated['class_id'],
            'enrolled_student_id' => $student->id,
            'status' => 'enrolled',
            'reviewed_by' => $request->user()?->id,
            'reviewed_at' => now(),
        ])->save();

        return redirect()->route('admin.admissions.index')
            ->with('flash.message', "{$admission->applicant_name_en} enrolled as Student (Roll #{$validated['roll_number']}).");
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'admission_info' => ['nullable', 'string', 'max:5000'],
            'admission_guidelines' => ['nullable', 'string', 'max:10000'],
        ]);

        $institution = Institution::current();
        $institution->forceFill($validated)->save();
        Institution::forgetCurrentCache();

        return redirect()->route('admin.admissions.index')
            ->with('flash.message', 'Admission circular & guidelines updated.');
    }

    public function printApplication(AdmissionApplication $admission): Response
    {
        $institution = Institution::current();
        $admission->load(['academicSession:id,session_name', 'targetClass:id,class_level,section_name', 'reviewer:id,name']);

        return Inertia::render('Admin/Admissions/Print', [
            'mode' => 'filled',
            'application' => $admission->toDisplayArray(),
            'school' => [
                ...$institution->toPublicArray(),
                'admission_info' => $institution->admission_info,
                'admission_guidelines' => $institution->admission_guidelines,
            ],
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
        ]);
    }

    public function printBlankForm(): Response
    {
        $institution = Institution::current();

        return Inertia::render('Admin/Admissions/Print', [
            'mode' => 'blank',
            'application' => null,
            'school' => [
                ...$institution->toPublicArray(),
                'admission_info' => $institution->admission_info,
                'admission_guidelines' => $institution->admission_guidelines,
            ],
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
        ]);
    }

    public function downloadApplicationPdf(AdmissionApplication $admission): HttpResponse
    {
        $institution = Institution::current();
        $admission->load(['academicSession:id,session_name', 'targetClass:id,class_level,section_name']);

        $filename = 'admission-form-'.strtolower($admission->application_no).'.pdf';

        return PdfService::downloadView('pdf.admission-form', [
            'mode' => 'filled',
            'application' => $admission,
            'school' => $institution,
            'logoDataUri' => $this->publicDiskImageToDataUri($institution->logo_path),
            'photoDataUri' => $this->publicDiskImageToDataUri($admission->photo_path),
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
        ], $filename);
    }

    public function downloadBlankFormPdf(): HttpResponse
    {
        $institution = Institution::current();

        return PdfService::downloadView('pdf.admission-form', [
            'mode' => 'blank',
            'application' => null,
            'school' => $institution,
            'logoDataUri' => $this->publicDiskImageToDataUri($institution->logo_path),
            'photoDataUri' => null,
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
        ], 'blank-admission-form.pdf');
    }

    public function downloadCircularPdf(): HttpResponse
    {
        $institution = Institution::current();

        $admissionFees = FeeStructure::query()
            ->where('institution_id', $institution->id)
            ->where('fee_type', FeeType::ADMISSION->value)
            ->where('is_active', true)
            ->with('class:id,class_level,section_name')
            ->get();

        return PdfService::downloadView('pdf.admission-circular', [
            'school' => $institution,
            'logoDataUri' => $this->publicDiskImageToDataUri($institution->logo_path),
            'admissionFees' => $admissionFees,
            'documentChecklist' => AdmissionApplication::DOCUMENT_CHECKLIST,
        ], 'admission-circular-'.now()->format('Y').'.pdf');
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePayload(Request $request): array
    {
        $phoneRule = fn (): \Closure => function (string $attribute, mixed $value, \Closure $fail): void {
            if (filled($value) && ! \App\Helpers\BangladeshPhone::isValid((string) $value)) {
                $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
            }
        };

        return $request->validate([
            'session_id' => ['nullable', 'exists:academic_sessions,id'],
            'class_id' => ['nullable', 'exists:classes_and_sections,id'],
            'applicant_name_en' => ['required', 'string', 'max:255'],
            'applicant_name_bn' => ['nullable', 'string', 'max:255'],
            'date_of_birth' => ['nullable', 'date'],
            'gender' => ['required', 'in:Male,Female,Other'],
            'blood_group' => ['nullable', 'string', 'max:10'],
            'religion' => ['nullable', 'string', 'max:40'],
            'nationality' => ['nullable', 'string', 'max:60'],
            'birth_certificate_number' => ['nullable', 'string', 'max:60'],
            'applying_for_class' => ['required', 'string', 'max:60'],
            'version' => ['nullable', 'string', 'max:30'],
            'shift' => ['nullable', 'string', 'max:30'],
            'group' => ['nullable', 'string', 'max:40'],
            'father_name_en' => ['nullable', 'string', 'max:255'],
            'father_name_bn' => ['nullable', 'string', 'max:255'],
            'father_nid' => ['nullable', 'string', 'max:40'],
            'father_phone' => ['nullable', 'string', $phoneRule()],
            'father_occupation' => ['nullable', 'string', 'max:80'],
            'mother_name_en' => ['nullable', 'string', 'max:255'],
            'mother_name_bn' => ['nullable', 'string', 'max:255'],
            'mother_nid' => ['nullable', 'string', 'max:40'],
            'mother_phone' => ['nullable', 'string', $phoneRule()],
            'mother_occupation' => ['nullable', 'string', 'max:80'],
            'guardian_name' => ['nullable', 'string', 'max:255'],
            'guardian_relation' => ['nullable', 'string', 'max:60'],
            'guardian_phone' => ['nullable', 'string', $phoneRule()],
            'guardian_address' => ['nullable', 'string', 'max:1000'],
            'present_address' => ['nullable', 'string', 'max:1000'],
            'permanent_address' => ['nullable', 'string', 'max:1000'],
            'previous_school' => ['nullable', 'string', 'max:255'],
            'previous_class' => ['nullable', 'string', 'max:60'],
            'previous_gpa' => ['nullable', 'numeric', 'min:0', 'max:5'],
            'tc_number' => ['nullable', 'string', 'max:60'],
            'submitted_documents' => ['nullable', 'array'],
            'submitted_documents.*' => ['string'],
            'admission_fee_amount' => ['nullable', 'numeric', 'min:0'],
            'fee_paid' => ['boolean'],
            'payment_reference' => ['nullable', 'string', 'max:80'],
            'admission_test_date' => ['nullable', 'date'],
            'admission_test_score' => ['nullable', 'numeric', 'min:0', 'max:1000'],
            'status' => ['nullable', Rule::in(AdmissionApplication::STATUSES)],
            'remarks' => ['nullable', 'string', 'max:2000'],
            'photo' => ['nullable', 'image', 'max:2048'],
            'remove_photo' => ['nullable', 'boolean'],
        ]);
    }

    private function generateApplicationNo(): string
    {
        $year = now()->format('Y');
        $prefix = "ADM-{$year}-";
        $latestId = (int) AdmissionApplication::query()->max('id') + 1;

        do {
            $candidate = $prefix.str_pad((string) $latestId, 4, '0', STR_PAD_LEFT);
            $latestId++;
        } while (AdmissionApplication::query()->where('application_no', $candidate)->exists());

        return $candidate;
    }

    private function publicDiskImageToDataUri(?string $path): ?string
    {
        if (! $path || ! Storage::disk('public')->exists($path)) {
            return null;
        }

        $raw = Storage::disk('public')->get($path);
        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'png' => 'image/png',
            'gif' => 'image/gif',
            'webp' => 'image/webp',
            'svg' => 'image/svg+xml',
            default => 'image/jpeg',
        };

        return 'data:'.$mime.';base64,'.base64_encode($raw);
    }
}
