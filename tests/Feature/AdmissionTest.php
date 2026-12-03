<?php

use App\Enums\UserRole;
use App\Models\AdmissionApplication;
use App\Models\Institution;
use App\Models\Student;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('manages admission applications, previews, printable forms, PDFs, circular, and enrollment', function () {
    Storage::fake('public');

    $institution = makeInstitution(['name_en' => 'Dhaka Ideal School', 'eiin_number' => 108444]);
    $session = makeAcademicSession(['session_name' => '2026']);
    $class = makeClass($institution, ['class_level' => 'Class 6', 'section_name' => 'A']);
    \App\Models\FeeStructure::forceCreate([
        'institution_id' => $institution->id,
        'class_id' => $class->id,
        'name_en' => 'Class 6 Admission Fee',
        'name_bn' => 'ষষ্ঠ শ্রেণি ভর্তি ফি',
        'fee_type' => \App\Enums\FeeType::ADMISSION->value,
        'amount' => 1500,
        'is_active' => true,
    ]);
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // 1. Index and Create pages render cleanly
    $this->actingAs($admin)
        ->get('/admin/admissions')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Admissions/Index')
            ->where('school.name_en', 'Dhaka Ideal School')
            ->has('documentChecklist')
            ->where('stats.total', 0)
        );

    $this->actingAs($admin)
        ->get('/admin/admissions/create')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Admissions/Form')
            ->where('application', null)
            ->has('sessions')
            ->has('classes')
        );

    // 2. Create admission application with optional photo & document checklist
    $this->actingAs($admin)
        ->post('/admin/admissions', [
            'session_id' => $session->id,
            'class_id' => $class->id,
            'applicant_name_en' => 'Tasnim Akter',
            'applicant_name_bn' => 'তাসনিম আক্তার',
            'date_of_birth' => '2014-03-15',
            'gender' => 'Female',
            'blood_group' => 'O+',
            'religion' => 'Islam',
            'applying_for_class' => 'Class 6',
            'version' => 'Bangla',
            'shift' => 'Morning',
            'father_name_en' => 'Md. Kamal Hossain',
            'father_phone' => '01711223344',
            'mother_name_en' => 'Nasima Begum',
            'guardian_name' => 'Md. Kamal Hossain',
            'guardian_relation' => 'Father',
            'guardian_phone' => '01711223344',
            'present_address' => 'Dhanmondi, Dhaka',
            'previous_school' => 'Green Primary School',
            'previous_class' => 'Class 5',
            'previous_gpa' => 5.00,
            'tc_number' => 'TC-2026-09',
            'submitted_documents' => ['birth_certificate', 'passport_photos', 'previous_marksheet'],
            'admission_fee_amount' => 500,
            'fee_paid' => 1,
            'payment_reference' => 'BKASH-TX991',
            'admission_test_date' => '2026-01-10',
            'admission_test_score' => 88.5,
            'status' => 'approved',
            'photo' => UploadedFile::fake()->image('applicant.jpg', 300, 300),
        ])
        ->assertRedirect('/admin/admissions')
        ->assertSessionHasNoErrors();

    $application = AdmissionApplication::query()->firstOrFail();
    expect($application->application_no)->toStartWith('ADM-')
        ->and($application->photo_path)->not->toBeNull()
        ->and(Storage::disk('public')->exists($application->photo_path))->toBeTrue()
        ->and($application->submitted_documents)->toContain('birth_certificate', 'passport_photos')
        ->and($application->fee_paid)->toBeTrue();

    // 3. Edit page, printable filled form & blank form views render cleanly
    $this->actingAs($admin)
        ->get("/admin/admissions/{$application->id}/edit")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Admissions/Form')
            ->where('application.application_no', $application->application_no)
        );

    $this->actingAs($admin)
        ->get("/admin/admissions/{$application->id}/print")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Admissions/Print')
            ->where('mode', 'filled')
            ->where('application.application_no', $application->application_no)
            ->where('application.photo_url', $application->photoUrl())
        );

    $this->actingAs($admin)
        ->get('/admin/admissions/blank-form/print')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Admissions/Print')
            ->where('mode', 'blank')
            ->where('application', null)
        );

    // 4. Update circular & guidelines
    $this->actingAs($admin)
        ->put('/admin/admissions/settings', [
            'admission_info' => 'Admission open for Session 2026. Deadline: 30 Dec.',
            'admission_guidelines' => 'Bring original birth certificate and 2 passport photos.',
        ])
        ->assertRedirect('/admin/admissions')
        ->assertSessionHasNoErrors();

    expect(Institution::current()->admission_info)->toContain('Session 2026');

    // 5. Downloadable PDFs (filled application, blank form, circular)
    $filledPdf = $this->actingAs($admin)->get("/admin/admissions/{$application->id}/pdf");
    $filledPdf->assertSuccessful();
    expect($filledPdf->headers->get('content-type'))->toContain('application/pdf')
        ->and($filledPdf->getContent())->toStartWith('%PDF');

    $blankPdf = $this->actingAs($admin)->get('/admin/admissions/blank-form/pdf');
    $blankPdf->assertSuccessful();
    expect($blankPdf->headers->get('content-type'))->toContain('application/pdf')
        ->and($blankPdf->getContent())->toStartWith('%PDF');

    $circularPdf = $this->actingAs($admin)->get('/admin/admissions/circular/pdf');
    $circularPdf->assertSuccessful();
    expect($circularPdf->headers->get('content-type'))->toContain('application/pdf')
        ->and($circularPdf->getContent())->toStartWith('%PDF');

    // 6. One-click Enroll as Student
    $this->actingAs($admin)
        ->post("/admin/admissions/{$application->id}/enroll", [
            'session_id' => $session->id,
            'class_id' => $class->id,
            'roll_number' => '15',
        ])
        ->assertRedirect('/admin/admissions')
        ->assertSessionHasNoErrors();

    $application->refresh();
    $student = Student::query()->findOrFail($application->enrolled_student_id);
    expect($application->status)->toBe('enrolled')
        ->and($student->name_en)->toBe('Tasnim Akter')
        ->and($student->roll_number)->toBe('15')
        ->and($student->photo_path)->not->toBeNull()
        ->and(Storage::disk('public')->exists($student->photo_path))->toBeTrue();
});
