<?php

use App\Enums\FeeType;
use App\Enums\InvoiceStatus;
use App\Enums\UserRole;
use App\Helpers\BangladeshPhone;
use App\Helpers\GradeScale;
use App\Models\AcademicSession;
use App\Models\AdmitCardTemplate;
use App\Models\AttendanceRecord;
use App\Models\ClassRoutine;
use App\Models\CommunicationSetting;
use App\Models\DocumentTemplate;
use App\Models\ExamSchedule;
use App\Models\FeeInvoice;
use App\Models\FeePayment;
use App\Models\FeeReceiptTemplate;
use App\Models\HomeworkAssignment;
use App\Models\IdCardTemplate;
use App\Models\Institution;
use App\Models\LeaveRequest;
use App\Models\QuestionPaper;
use App\Models\SchoolHoliday;
use App\Models\SystemSetting;
use App\Models\Teacher;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\ZktecoDevice;
use App\Services\ResultService;
use App\Services\ZktecoService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

// ---------------------------------------------------------------------------
// 1. Bangladesh Grading, Component Pass, 4th-Subject & Merit Rank Fixes
// ---------------------------------------------------------------------------

it('handles decimal percentage boundaries without gaps in GradeScale', function () {
    expect(GradeScale::calculate(79.5, 100, 33)['grade'])->toBe('A')
        ->and(GradeScale::calculate(79.5, 100, 33)['point'])->toBe(4.0)
        ->and(GradeScale::calculate(39.6, 50, 17)['grade'])->toBe('A')
        ->and(GradeScale::calculate(39.6, 50, 17)['point'])->toBe(4.0)
        ->and(GradeScale::calculate(69.7, 100, 33)['grade'])->toBe('A-')
        ->and(GradeScale::calculate(32.9, 100, 33)['grade'])->toBe('F');
});

it('fails subject when a student fails a written/MCQ component despite >=33 total', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $exam = makeExam($institution, $session->id);
    $student = makeStudent($institution);

    $physics = makeSubject($institution, [
        'name_en' => 'Physics',
        'full_marks' => 100,
        'pass_marks' => 33,
        'written_full_marks' => 70,
        'written_pass_marks' => 23,
        'mcq_full_marks' => 30,
        'mcq_pass_marks' => 10,
    ]);

    // Total = 43 (>= 33), written = 35 (>= 23), mcq = 8 (< 10 pass bar!)
    $mark = \App\Models\Mark::forceCreate([
        'exam_id' => $exam->id,
        'subject_id' => $physics->id,
        'student_id' => $student->id,
        'written_marks' => 35,
        'mcq_marks' => 8,
        'practical_marks' => 0,
        'total_marks' => 43,
        'is_absent' => false,
    ]);

    $evaluated = app(ResultService::class)->evaluateMark($mark->load('subject'));

    expect($evaluated['passed'])->toBeFalse()
        ->and($evaluated['grade'])->toBe('F')
        ->and($evaluated['point'])->toBe(0.0)
        ->and($evaluated['component_failed'])->toBeTrue();
});

it('applies Bangladesh 4th optional subject bonus points and excludes failed students from merit rank', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $exam = makeExam($institution, $session->id);

    $math = makeSubject($institution, ['name_en' => 'Mathematics', 'subject_type' => 'compulsory']);
    $english = makeSubject($institution, ['name_en' => 'English', 'subject_type' => 'compulsory']);
    $ict = makeSubject($institution, ['name_en' => 'Higher Math (Optional)', 'subject_type' => 'optional']);

    $s1 = makeStudent($institution, ['roll_number' => '1']); // GPA: (4.0+4.0 + (5.0-2.0))/2 = 5.5 -> capped 5.00
    makeMark($exam, $math, $s1, 75);
    makeMark($exam, $english, $s1, 75);
    makeMark($exam, $ict, $s1, 88);

    $s2 = makeStudent($institution, ['roll_number' => '2']); // Exact tie with s1 -> Position 1 too!
    makeMark($exam, $math, $s2, 75);
    makeMark($exam, $english, $s2, 75);
    makeMark($exam, $ict, $s2, 88);

    $s3 = makeStudent($institution, ['roll_number' => '3']); // Passes compulsory (3.5), fails optional -> STILL passes overall without bonus!
    makeMark($exam, $math, $s3, 65);
    makeMark($exam, $english, $s3, 65);
    makeMark($exam, $ict, $s3, 20);

    $s4 = makeStudent($institution, ['roll_number' => '4']); // Fails compulsory -> overall F, position null
    makeMark($exam, $math, $s4, 90);
    makeMark($exam, $english, $s4, 20);

    $tabulation = app(ResultService::class)->classResults($exam);
    $byRoll = collect($tabulation['rows'])->keyBy('roll_number');

    expect($byRoll['1']['gpa'])->toBe(5.0)
        ->and($byRoll['1']['position'])->toBe(1)
        ->and($byRoll['2']['position'])->toBe(1)
        ->and($byRoll['3']['passed'])->toBeTrue()
        ->and($byRoll['3']['gpa'])->toBe(3.5)
        ->and($byRoll['3']['position'])->toBe(3)
        ->and($byRoll['4']['passed'])->toBeFalse()
        ->and($byRoll['4']['position'])->toBeNull();
});

// ---------------------------------------------------------------------------
// 2. Core Bug Fixes, Timezone & Security Hardening
// ---------------------------------------------------------------------------

it('defaults timezone to Asia/Dhaka and fixes AcademicSession creation', function () {
    expect(config('app.timezone'))->toBe('Asia/Dhaka');

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->post('/admin/academic-sessions', [
            'session_name' => '2026-2027',
            'start_date' => '2026-01-01',
            'end_date' => '2026-12-31',
            'is_active' => true,
        ])
        ->assertRedirect('/admin/academic-sessions');

    expect(AcademicSession::query()->where('session_name', '2026-2027')->exists())->toBeTrue();
});

it('normalizes Bangladesh phone formats and authenticates local or +880 variants', function () {
    expect(BangladeshPhone::normalize('+880 1711-223344'))->toBe('01711223344')
        ->and(BangladeshPhone::normalize('8801812345678'))->toBe('01812345678')
        ->and(BangladeshPhone::isValid('01112345678'))->toBeFalse();

    $user = User::factory()->create([
        'role' => UserRole::TEACHER,
        'phone' => '01711223344',
        'password' => 'secret-pass-1',
        'is_active' => true,
    ]);

    $this->post('/login', [
        'phone' => '+880 1711-223344',
        'password' => 'secret-pass-1',
    ])->assertRedirect('/teacher/dashboard');

    $this->assertAuthenticatedAs($user);
});

it('redacts SMS/SMTP secrets from CommunicationSetting serialization and blocks SSRF URLs', function () {
    makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $setting = CommunicationSetting::current();
    $setting->forceFill([
        'sms_api_key' => 'super-secret-token',
        'mail_password' => 'smtp-secret-pw',
    ])->save();

    $serialized = $setting->fresh()->toArray();
    expect($serialized)->not->toHaveKeys(['sms_api_key', 'mail_password']);

    $this->actingAs($admin)
        ->get('/admin/communication/messages')
        ->assertInertia(fn (Assert $page) => $page
            ->where('settings.sms_api_key', '')
            ->where('settings.has_sms_api_key', true)
            ->where('settings.mail_password', '')
            ->where('settings.has_mail_password', true)
        );

    // Blank password/key preserves saved secret, while private/loopback SSRF SMS URLs fail validation
    $this->actingAs($admin)
        ->put('/admin/communication/settings', [
            'sms_provider' => 'greenweb',
            'sms_api_key' => '',
            'sms_api_url' => 'http://169.254.169.254/latest/meta-data',
            'sms_enabled' => true,
            'mail_mailer' => 'smtp',
            'mail_port' => 587,
            'mail_password' => '',
            'email_enabled' => true,
        ])
        ->assertSessionHasErrors('sms_api_url');

    expect($setting->fresh()->sms_api_key)->toBe('super-secret-token');
});

it('hardens ZKTeco IP checks, strips binary NUL bytes, and authenticates /iclock/cdata punches', function () {
    $institution = makeInstitution();
    $class = makeClass($institution);
    $student = makeStudent($institution, ['class_id' => $class->id, 'roll_number' => '101']);
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // SSRF IP blocked, LAN RFC1918 allowed
    $this->actingAs($admin)
        ->post('/admin/attendance/zkteco/settings', [
            'name' => 'Bad Gateway',
            'ip_address' => '169.254.169.254',
            'port' => 4370,
            'is_enabled' => true,
            'protocol' => 'udp',
            'mapping_field' => 'roll_number',
            'late_threshold' => '09:15',
        ])
        ->assertSessionHasErrors('ip_address');

    // Binary C-string NUL-byte parsing
    $zk = app(ZktecoService::class);
    $packed = pack('VV', 0, 0)
        .str_pad("101\0GARBAGE", 24, "\0")
        .pack('V', 0 + (55 * 60) + (8 * 3600) + (4 * 86400)) // minimal check via timestamp packing
        .str_repeat("\0", 12);
    // Test raw packed NUL handling with a valid timestamp in 2026:
    $timeEncoded = 10 + 15 * 60 + 9 * 3600 + 10 * 86400 + 2 * 31 * 86400 + 26 * 12 * 31 * 86400; // Wait - formula reverses %60, %60, %24, %31, %12, /12 + 2000:
    $val = 10 + 60 * (15 + 60 * (8 + 24 * (9 + 31 * (4 + 12 * 26))));
    $record = pack('VV', 0, 0).str_pad("101\0XYZ", 24, 'X').pack('V', $val).str_repeat("\0", 12);
    $punches = $zk->parseBinaryAttendanceBuffer($record);
    expect($punches)->toHaveCount(1)
        ->and($punches[0]['pin'])->toBe('101')
        ->and($punches[0]['date'])->toBe('2026-05-10');

    // ADMS /iclock/cdata authenticates device SN & adms_secret and stores actual punch date
    ZktecoDevice::forceCreate([
        'institution_id' => $institution->id,
        'name' => 'Main Gate',
        'serial_number' => 'ZK-GATE-01',
        'adms_secret' => 'secret-adms-token',
        'ip_address' => '192.168.1.201',
        'port' => 4370,
        'is_enabled' => true,
        'mapping_field' => 'roll_number',
        'late_threshold' => '09:15:00',
    ]);

    $this->post('/iclock/cdata?SN=ZK-GATE-01&token=wrong', [], [])
        ->assertStatus(403);

    $this->call(
        'POST',
        '/iclock/cdata?SN=ZK-GATE-01&token=secret-adms-token',
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'text/plain'],
        "101\t2026-05-11 08:45:00\t0\t1\n"
    )->assertSuccessful();

    expect(
        AttendanceRecord::query()
            ->where('student_id', $student->id)
            ->whereDate('date', '2026-05-11')
            ->where('status', 'present')
            ->exists()
    )->toBeTrue();
});

it('enforces scoped roll_number uniqueness on student store', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    makeStudent($institution, ['session_id' => $session->id, 'class_id' => $class->id, 'roll_number' => '05']);

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->post('/admin/students', [
            'name_en' => 'Duplicate Roll Student',
            'name_bn' => 'রোল ডুপ্লিকেট',
            'gender' => 'male',
            'session_id' => $session->id,
            'class_id' => $class->id,
            'roll_number' => '05',
            'guardian_phone' => '01711223344',
        ])
        ->assertSessionHasErrors('roll_number');
});

// ---------------------------------------------------------------------------
// 3. Admit Cards, Templates, Exam Schedules & Fee Clearance Gate
// ---------------------------------------------------------------------------

it('manages exam schedules, customizes admit card templates, and serves printable admit cards', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $subject = makeSubject($institution, ['class_level' => $class->class_level, 'code' => 'MATH-101']);
    $exam = makeExam($institution, $session->id);

    $studentUser = User::factory()->create(['role' => UserRole::STUDENT]);
    $student = makeStudent($institution, [
        'user_id' => $studentUser->id,
        'class_id' => $class->id,
        'session_id' => $session->id,
        'roll_number' => '12',
    ]);

    $headmaster = User::factory()->create(['role' => UserRole::HEADMASTER]);

    // Headmaster sets Exam Schedule slot
    $this->actingAs($headmaster)
        ->post('/admin/exams/schedules', [
            'exam_id' => $exam->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'exam_date' => '2026-06-01',
            'start_time' => '10:00',
            'end_time' => '13:00',
            'room_number' => 'Hall-A',
            'seat_range' => 'Roll 01 - 40',
        ])
        ->assertRedirect();

    expect(ExamSchedule::query()->where('exam_id', $exam->id)->count())->toBe(1);

    // Headmaster creates custom 2-per-page admit card template requiring fee clearance
    $this->actingAs($headmaster)
        ->post('/admin/admit-cards/templates', [
            'name' => 'Annual Compact 2-Up',
            'style' => 'compact_dual',
            'header_title_en' => 'ADMIT CARD',
            'header_title_bn' => 'প্রবেশপত্র',
            'accent_color' => '#0f766e',
            'paper_size' => 'A4',
            'cards_per_page' => 2,
            'show_photo' => true,
            'show_schedule' => true,
            'show_seat_plan' => true,
            'show_fee_clearance' => true,
            'require_fee_clearance' => true,
            'show_watermark' => true,
            'controller_title_en' => 'Headmaster',
            'controller_title_bn' => 'প্রধান শিক্ষক',
            'class_teacher_label_en' => 'Class Teacher',
            'class_teacher_label_bn' => 'শ্রেণি শিক্ষক',
            'is_default' => true,
        ])
        ->assertRedirect();

    // Unpaid invoice blocks student admit card print when require_fee_clearance = true
    FeeInvoice::forceCreate([
        'institution_id' => $institution->id,
        'student_id' => $student->id,
        'invoice_number' => 'INV-2026-9001',
        'fee_type' => FeeType::EXAM_FEE,
        'title_en' => 'Exam Fee',
        'amount' => 500,
        'paid_amount' => 0,
        'due_date' => '2026-05-20',
        'status' => InvoiceStatus::PENDING,
    ]);

    $this->actingAs($studentUser)
        ->get("/student/admit-cards/{$exam->id}/print")
        ->assertRedirect('/student/dashboard')
        ->assertSessionHas('flash.error');

    // Clear fee -> student admit card print unlocks and renders schedule
    FeeInvoice::query()->where('student_id', $student->id)->update([
        'paid_amount' => 500,
        'status' => InvoiceStatus::PAID,
    ]);

    $this->actingAs($studentUser)
        ->get("/student/admit-cards/{$exam->id}/print")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Exams/AdmitCardPrint')
            ->has('cards', 1)
            ->where('cards.0.roll_number', '12')
            ->has('cards.0.schedules', 1)
            ->where('template.cards_per_page', 2)
        );
});

it('provides admit card live preview payloads for admin, student, and parent while respecting fee clearance lock', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $subject = makeSubject($institution, ['class_level' => $class->class_level, 'code' => 'BAN-101']);
    $exam = makeExam($institution, $session->id);

    $headmaster = User::factory()->create(['role' => UserRole::HEADMASTER]);
    $studentUser = User::factory()->create(['role' => UserRole::STUDENT]);
    $parentUser = User::factory()->create(['role' => UserRole::PARENT]);

    $student = makeStudent($institution, [
        'user_id' => $studentUser->id,
        'class_id' => $class->id,
        'session_id' => $session->id,
        'roll_number' => '18',
    ]);
    $student->guardians()->attach($parentUser->id, ['relation' => 'Father']);

    ExamSchedule::forceCreate([
        'institution_id' => $institution->id,
        'exam_id' => $exam->id,
        'class_id' => $class->id,
        'subject_id' => $subject->id,
        'exam_date' => '2026-06-05',
        'start_time' => '10:00',
        'end_time' => '13:00',
        'room_number' => 'Hall-B',
        'seat_range' => 'Roll 01 - 30',
    ]);

    AdmitCardTemplate::forceCreate([
        'institution_id' => $institution->id,
        'name' => 'Default Fee-Locked Template',
        'style' => 'classic_board',
        'header_title_en' => 'ADMIT CARD',
        'header_title_bn' => 'প্রবেশপত্র',
        'accent_color' => '#1e3a8a',
        'paper_size' => 'A4',
        'cards_per_page' => 1,
        'show_photo' => true,
        'show_schedule' => true,
        'show_seat_plan' => true,
        'show_fee_clearance' => true,
        'require_fee_clearance' => true,
        'show_watermark' => true,
        'controller_title_en' => 'Headmaster',
        'controller_title_bn' => 'প্রধান শিক্ষক',
        'class_teacher_label_en' => 'Class Teacher',
        'class_teacher_label_bn' => 'শ্রেণি শিক্ষক',
        'is_default' => true,
    ]);

    FeeInvoice::forceCreate([
        'institution_id' => $institution->id,
        'student_id' => $student->id,
        'invoice_number' => 'INV-2026-9099',
        'fee_type' => FeeType::EXAM_FEE,
        'title_en' => 'Exam Fee',
        'amount' => 700,
        'paid_amount' => 0,
        'due_date' => '2026-05-25',
        'status' => InvoiceStatus::PENDING,
    ]);

    // Admin always receives full live preview data (school, schedules, student identity fields)
    $this->actingAs($headmaster)
        ->get("/admin/admit-cards?exam_id={$exam->id}&class_id={$class->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Exams/AdmitCards')
            ->where('school.name_en', 'Test School')
            ->has('schedules', 1)
            ->where('schedules.0.subject_code', 'BAN-101')
            ->has('students', 1)
            ->where('students.0.roll_number', '18')
            ->where('students.0.fee_cleared', false)
        );

    // Locked student & parent do not receive preview card payloads while dues remain unpaid
    $this->actingAs($studentUser)
        ->get('/student/admit-cards')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Student/AdmitCards/Index')
            ->where('requireFeeClearance', true)
            ->where('previewCardsByExam', [])
            ->missing("previewCardsByExam.{$exam->id}")
        );

    $this->actingAs($parentUser)
        ->get('/parent/admit-cards')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/AdmitCards/Index')
            ->where('requireFeeClearance', true)
            ->where('previewCards', [])
            ->missing("previewCards.{$student->id}-{$exam->id}")
        );

    // Clearing dues unlocks preview payloads for both student and parent portals
    FeeInvoice::query()->where('student_id', $student->id)->update([
        'paid_amount' => 700,
        'status' => InvoiceStatus::PAID,
    ]);

    $this->actingAs($studentUser)
        ->get('/student/admit-cards')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Student/AdmitCards/Index')
            ->where('school.name_en', 'Test School')
            ->where("previewCardsByExam.{$exam->id}.roll_number", '18')
            ->has("previewCardsByExam.{$exam->id}.schedules", 1)
        );

    $this->actingAs($parentUser)
        ->get('/parent/admit-cards')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Parent/AdmitCards/Index')
            ->where('school.name_en', 'Test School')
            ->where("previewCards.{$student->id}-{$exam->id}.roll_number", '18')
            ->has("previewCards.{$student->id}-{$exam->id}.schedules", 1)
        );
});

it('reflects updated school logo, name, contact, headmaster, and class teacher details across admit cards', function () {
    Storage::fake('public');

    $institution = makeInstitution();
    $session = makeAcademicSession();
    $teacher = Teacher::forceCreate([
        'institution_id' => $institution->id,
        'name_en' => 'Farhana Yasmin',
        'name_bn' => 'ফারহানা ইয়াসমিন',
        'gender' => 'Female',
        'designation' => 'Senior Teacher',
        'is_active' => true,
    ]);
    $class = makeClass($institution, [
        'version' => 'English',
        'class_teacher_id' => $teacher->id,
    ]);
    $exam = makeExam($institution, $session->id);

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);
    $studentUser = User::factory()->create(['role' => UserRole::STUDENT]);
    $student = makeStudent($institution, [
        'user_id' => $studentUser->id,
        'class_id' => $class->id,
        'session_id' => $session->id,
        'roll_number' => '07',
        'father_name_en' => 'Md. Kamal Uddin',
        'father_name_bn' => 'মোঃ কামাল উদ্দিন',
    ]);

    // Update institutional profile including uploaded logo & headmaster name
    $this->actingAs($admin)
        ->put('/admin/settings', [
            'name_en' => 'Motijheel Ideal High School',
            'name_bn' => 'মতিঝিল আইডিয়াল উচ্চ বিদ্যালয়',
            'eiin_number' => 108555,
            'board_affiliation' => 'Dhaka',
            'mpo_status' => true,
            'established_year' => 1965,
            'address' => 'Motijheel C/A, Dhaka-1000',
            'phone' => '+8801711000999',
            'email' => 'office@motijheel.edu.bd',
            'website' => 'https://motijheel.edu.bd',
            'headmaster_name_en' => 'Dr. Hafizur Rahman',
            'headmaster_name_bn' => 'ড. হাফিজুর রহমান',
            'logo' => UploadedFile::fake()->image('crest.png', 160, 160),
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $updated = Institution::current();
    expect($updated->logo_path)->not->toBeNull();

    // Admin preview & bulk print both carry every institutional & authority field
    $this->actingAs($admin)
        ->get("/admin/admit-cards?exam_id={$exam->id}&class_id={$class->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->where('school.name_en', 'Motijheel Ideal High School')
            ->where('school.name_bn', 'মতিঝিল আইডিয়াল উচ্চ বিদ্যালয়')
            ->where('school.eiin_number', 108555)
            ->where('school.board_affiliation', 'Dhaka')
            ->where('school.established_year', 1965)
            ->where('school.phone', '+8801711000999')
            ->where('school.email', 'office@motijheel.edu.bd')
            ->where('school.website', 'https://motijheel.edu.bd')
            ->where('school.headmaster_name_en', 'Dr. Hafizur Rahman')
            ->where('school.logo_url', $updated->logoUrl())
            ->where('students.0.class_teacher_name_en', 'Farhana Yasmin')
            ->where('students.0.father_name_bn', 'মোঃ কামাল উদ্দিন')
            ->where('students.0.version', 'English')
        );

    $this->actingAs($studentUser)
        ->get("/student/admit-cards/{$exam->id}/print")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Exams/AdmitCardPrint')
            ->where('school.name_en', 'Motijheel Ideal High School')
            ->where('school.logo_url', $updated->logoUrl())
            ->where('school.headmaster_name_en', 'Dr. Hafizur Rahman')
            ->where('cards.0.class_teacher_name_en', 'Farhana Yasmin')
        );
});

// ---------------------------------------------------------------------------
// 4. Teacher Question Paper Submission, Moderation & Print Workflow
// ---------------------------------------------------------------------------

it('lets teachers submit CQ/MCQ question papers, headmaster approve, and print exam papers', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $subject = makeSubject($institution, ['class_level' => $class->class_level]);
    $exam = makeExam($institution, $session->id);

    $teacher1 = User::factory()->create(['role' => UserRole::TEACHER, 'name' => 'Karim Sir']);
    $teacher2 = User::factory()->create(['role' => UserRole::TEACHER, 'name' => 'Other Teacher']);
    $headmaster = User::factory()->create(['role' => UserRole::HEADMASTER]);

    // Teacher creates and immediately submits CQ + MCQ paper
    $this->actingAs($teacher1)
        ->post('/teacher/questions', [
            'exam_id' => $exam->id,
            'subject_id' => $subject->id,
            'class_id' => $class->id,
            'title_en' => 'Math Mid Term Paper',
            'title_bn' => 'গণিত অর্ধ-বার্ষিক প্রশ্নপত্র',
            'language' => 'both',
            'time_allowed_minutes' => 150,
            'full_marks' => 100,
            'print_layout' => 'two_column',
            'submit_now' => true,
            'items' => [
                [
                    'section_label' => 'Part A: CQ (সৃজনশীল)',
                    'question_type' => 'cq',
                    'marks' => 10,
                    'stem_text' => 'একটি সমকোণী ত্রিভুজের অতিভুজ ১০ সে.মি.।',
                    'sub_questions' => [
                        ['label' => 'ক', 'text' => 'পিথাগোরাসের উপপাদ্যটি বিবৃত কর।', 'marks' => 2],
                        ['label' => 'খ', 'text' => 'অপর বাহুদ্বয়ের সম্পর্ক নির্ণয় কর।', 'marks' => 4],
                        ['label' => 'গ', 'text' => 'ক্ষেত্রফল নির্ণয় কর।', 'marks' => 4],
                    ],
                ],
                [
                    'section_label' => 'Part B: MCQ',
                    'question_type' => 'mcq',
                    'marks' => 1,
                    'stem_text' => 'সমকোণী ত্রিভুজের বৃহত্তম বাহুকে কী বলে?',
                    'options' => ['ক' => 'লম্ব', 'খ' => 'ভূমি', 'গ' => 'অতিভুজ', 'ঘ' => 'কর্ণ'],
                    'correct_answer' => 'গ',
                ],
            ],
        ])
        ->assertRedirect('/teacher/questions');

    $paper = QuestionPaper::query()->first();
    expect($paper)->not->toBeNull()
        ->and($paper->status)->toBe(QuestionPaper::STATUS_SUBMITTED)
        ->and($paper->items()->count())->toBe(2);

    // Admin & Headmaster receive notification
    expect(UserNotification::query()->where('target_role', 'headmaster')->count())->toBe(1);

    // Other teacher cannot edit or print another teacher's paper
    $this->actingAs($teacher2)
        ->get("/teacher/questions/{$paper->id}/print")
        ->assertRedirect('/teacher/dashboard');

    // Teacher opens print view cleanly
    $this->actingAs($teacher1)
        ->get("/teacher/questions/{$paper->id}/print")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Exams/QuestionPaperPrint')
            ->where('paper.title_en', 'Math Mid Term Paper')
            ->has('paper.items', 2)
        );

    // Headmaster approves paper, then marks printed on print view
    $this->actingAs($headmaster)
        ->post("/admin/question-papers/{$paper->id}/review", [
            'status' => 'approved',
            'review_notes' => 'Clear Bangla & English formatting.',
        ])
        ->assertRedirect();

    expect($paper->fresh()->status)->toBe(QuestionPaper::STATUS_APPROVED);

    $this->actingAs($headmaster)
        ->get("/admin/question-papers/{$paper->id}/print?mark_printed=1")
        ->assertSuccessful();

    expect($paper->fresh()->status)->toBe(QuestionPaper::STATUS_PRINTED);
});

// ---------------------------------------------------------------------------
// 5. Teacher Portal, Routines Clash, Leave-to-Attendance Sync, Holidays, Receipts, Users CRUD
// ---------------------------------------------------------------------------

it('grants teachers portal attendance & marks entry while keeping /admin/results/{exam} blocked', function () {
    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $student = makeStudent($institution, ['class_id' => $class->id]);
    $subject = makeSubject($institution);
    $exam = makeExam($institution, $session->id);

    $teacher = User::factory()->create(['role' => UserRole::TEACHER]);

    $this->actingAs($teacher)->get('/teacher/attendance')->assertSuccessful();

    $this->actingAs($teacher)
        ->post('/teacher/attendance', [
            'date' => '2026-06-02',
            'class_id' => $class->id,
            'records' => [
                ['student_id' => $student->id, 'status' => 'present', 'remarks' => 'On time'],
            ],
        ])
        ->assertRedirect();

    expect(AttendanceRecord::query()->where('student_id', $student->id)->where('status', 'present')->exists())->toBeTrue();

    $this->actingAs($teacher)
        ->post("/teacher/exams/{$exam->id}/marks", [
            'marks' => [
                ['student_id' => $student->id, 'subject_id' => $subject->id, 'written_marks' => 82, 'mcq_marks' => 0, 'practical_marks' => 0],
            ],
        ])
        ->assertRedirect();

    // Preserved contract: teacher still blocked from /admin/results/{exam}
    $this->actingAs($teacher)
        ->get("/admin/results/{$exam->id}")
        ->assertRedirect('/teacher/dashboard')
        ->assertSessionHas('flash.error');
});

it('prevents class routine teacher clash and syncs approved student leave into attendance', function () {
    $institution = makeInstitution();
    $classA = makeClass($institution, ['section_name' => 'A']);
    $classB = makeClass($institution, ['section_name' => 'B']);
    $subject = makeSubject($institution);
    $teacherEntity = Teacher::forceCreate([
        'institution_id' => $institution->id,
        'name_en' => 'Rahman Sir',
        'name_bn' => 'রহমান স্যার',
        'designation' => 'Assistant Teacher',
        'gender' => 'Male',
        'is_active' => true,
    ]);

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // Class A Sunday Period 1 succeeds
    $this->actingAs($admin)
        ->post('/admin/routines', [
            'class_id' => $classA->id,
            'subject_id' => $subject->id,
            'teacher_id' => $teacherEntity->id,
            'day_of_week' => 'sunday',
            'period_number' => 1,
            'start_time' => '09:00',
            'end_time' => '09:45',
            'room_number' => '101',
        ])
        ->assertSessionHasNoErrors();

    // Assigning same teacher to Class B Sunday Period 1 fails clash check!
    $this->actingAs($admin)
        ->post('/admin/routines', [
            'class_id' => $classB->id,
            'subject_id' => $subject->id,
            'teacher_id' => $teacherEntity->id,
            'day_of_week' => 'sunday',
            'period_number' => 1,
            'start_time' => '09:00',
            'end_time' => '09:45',
            'room_number' => '102',
        ])
        ->assertSessionHasErrors('teacher_id');

    expect(ClassRoutine::query()->count())->toBe(1);

    // Seed Bangladesh holiday (2026-06-08 Mon) and apply Student leave for Sun–Tue (2026-06-07..2026-06-09)
    SchoolHoliday::forceCreate([
        'institution_id' => $institution->id,
        'title_en' => 'Special School Holiday',
        'start_date' => '2026-06-08',
        'end_date' => '2026-06-08',
        'holiday_type' => 'institutional',
        'is_active' => true,
    ]);

    $studentUser = User::factory()->create(['role' => UserRole::STUDENT]);
    $student = makeStudent($institution, ['user_id' => $studentUser->id, 'class_id' => $classA->id]);

    $this->actingAs($studentUser)
        ->post('/student/leaves', [
            'leave_type' => 'sick',
            'start_date' => '2026-06-07', // Sunday (working)
            'end_date' => '2026-06-09',   // Tuesday (working), 2026-06-08 skipped as holiday
            'reason' => 'High fever',
        ])
        ->assertSessionHasNoErrors();

    $leave = LeaveRequest::query()->first();

    $this->actingAs($admin)
        ->post("/admin/leaves/{$leave->id}/review", ['status' => 'approved'])
        ->assertRedirect();

    expect(AttendanceRecord::query()->where('student_id', $student->id)->where('status', 'leave')->count())->toBe(2)
        ->and(AttendanceRecord::query()->where('student_id', $student->id)->whereDate('date', '2026-06-08')->exists())->toBeFalse();
});

it('issues manual fees, applies waivers, prints money receipts, and persists Users CRUD + System Settings', function () {
    $institution = makeInstitution();
    $class = makeClass($institution);
    $student = makeStudent($institution, ['class_id' => $class->id]);
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // Manual exam fee invoice for class
    $this->actingAs($admin)
        ->post('/admin/fees/invoices', [
            'fee_type' => 'exam_fee',
            'title_en' => 'Annual Exam Fee',
            'amount' => 1000,
            'due_date' => '2026-07-10',
            'target_scope' => 'class',
            'class_id' => $class->id,
        ])
        ->assertSessionHasNoErrors();

    $invoice = FeeInvoice::query()->first();
    expect((float) $invoice->amount)->toBe(1000.0);

    // Apply 300 discount
    $this->actingAs($admin)
        ->post("/admin/fees/invoices/{$invoice->id}/waiver", [
            'discount_amount' => 300,
            'waiver_reason' => 'Stipend / Merit Discount',
            'waive_full' => false,
        ])
        ->assertSessionHasNoErrors();

    expect($invoice->fresh()->balance())->toBe(700.0);

    // Pay remaining 700 and print receipt
    $this->actingAs($admin)
        ->post('/admin/fees/payments', [
            'student_id' => $student->id,
            'fee_invoice_id' => $invoice->id,
            'amount' => 700,
            'payment_method' => 'bkash',
            'reference_number' => 'BK999111',
            'paid_at' => '2026-07-01',
        ])
        ->assertSessionHasNoErrors();

    $payment = FeePayment::query()->first();
    expect($invoice->fresh()->status)->toBe(InvoiceStatus::PAID)
        ->and($payment->receipt_number)->toStartWith('RCPT-');

    $this->actingAs($admin)
        ->get("/admin/fees/payments/{$payment->id}/receipt")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Fees/ReceiptPrint')
            ->where('payment.receipt_number', $payment->receipt_number)
        );

    // Certificates & Homework & User CRUD & System Settings persistence
    $this->actingAs($admin)
        ->get("/admin/certificates/students/{$student->id}/print?type=tc")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page->component('Admin/Certificates/DocumentPrint'));

    $this->actingAs($admin)
        ->post('/admin/users', [
            'name' => 'New Clerk',
            'phone' => '01911223344',
            'role' => 'staff',
            'password' => 'clerkpass123',
            'is_active' => true,
        ])
        ->assertSessionHasNoErrors();

    $createdUser = User::query()->where('phone', '01911223344')->first();
    expect($createdUser)->not->toBeNull();

    $this->actingAs($admin)
        ->patch("/admin/users/{$createdUser->id}/toggle")
        ->assertSessionHasNoErrors();
    expect($createdUser->fresh()->is_active)->toBeFalse();

    $this->actingAs($admin)
        ->put('/admin/settings/system', [
            'values' => [
                'app_name' => 'Dhaka Model High School SMS',
                'require_fee_clearance_for_admit' => true,
            ],
        ])
        ->assertSessionHasNoErrors();

    expect(SystemSetting::getValue('app_name', null, $institution->id))->toBe('Dhaka Model High School SMS')
        ->and(SystemSetting::getValue('require_fee_clearance_for_admit', false, $institution->id))->toBeTrue();

    // Homework works across teacher/student
    $teacher = User::factory()->create(['role' => UserRole::TEACHER]);
    $this->actingAs($teacher)
        ->post('/teacher/homework', [
            'class_id' => $class->id,
            'subject_id' => makeSubject($institution)->id,
            'title_en' => 'Chapter 3 Exercises',
            'description' => 'Complete Q1 to Q5 in notebook.',
            'assigned_date' => '2026-06-15',
            'due_date' => '2026-06-18',
        ])
        ->assertSessionHasNoErrors();

    expect(HomeworkAssignment::query()->count())->toBe(1);
});

it('renders /admin/fees/invoices cleanly with default CarbonImmutable range and invalid date fallback', function () {
    $institution = makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->get('/admin/fees/invoices')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Fees/Invoices/Index')
            ->has('collectionReport')
        );

    $this->actingAs($admin)
        ->get('/admin/fees/invoices?from=invalid-date&to=also-bad')
        ->assertSuccessful();
});

it('manages ID card templates, renders preview props, and prints styled student ID cards', function () {
    $institution = makeInstitution(['name_en' => 'Chittagong Collegiate School']);
    $class = makeClass($institution, ['version' => 'Bangla']);
    $student = makeStudent($institution, [
        'class_id' => $class->id,
        'roll_number' => '21',
        'father_name_en' => 'Md. Rafiqul Haque',
        'blood_group' => 'B+',
    ]);

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // Default template auto-provisions and preview payload renders on index
    $this->actingAs($admin)
        ->get('/admin/certificates')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Certificates/Index')
            ->where('school.name_en', 'Chittagong Collegiate School')
            ->has('templates', 1)
            ->has('students', 1)
            ->where('students.0.blood_group', 'B+')
            ->where('students.0.father_name_en', 'Md. Rafiqul Haque')
        );

    // Create a custom landscape smart ID card template as default
    $this->actingAs($admin)
        ->post('/admin/certificates/id-cards/templates', [
            'name' => 'Landscape Smart ID 2026',
            'style' => 'landscape_smart',
            'orientation' => 'landscape',
            'header_title_en' => 'STUDENT PASS',
            'header_title_bn' => 'শিক্ষার্থী পাস',
            'sub_header_en' => 'Academic Year 2026',
            'accent_color' => '#0f766e',
            'cards_per_row' => 2,
            'show_photo' => true,
            'show_blood_group' => true,
            'show_father_name' => true,
            'show_guardian_phone' => true,
            'show_address' => true,
            'show_dob' => true,
            'show_watermark' => true,
            'show_qr_code' => true,
            'valid_until_label' => 'Valid until Dec 2026',
            'authority_label_en' => 'Headmaster',
            'authority_label_bn' => 'প্রধান শিক্ষক',
            'back_notice_en' => 'Return if found.',
            'is_default' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $custom = IdCardTemplate::query()->where('name', 'Landscape Smart ID 2026')->firstOrFail();
    expect($custom->is_default)->toBeTrue()
        ->and(IdCardTemplate::query()->where('is_default', true)->count())->toBe(1);

    // Print route applies selected template cleanly
    $this->actingAs($admin)
        ->get("/admin/certificates/id-cards/print?template_id={$custom->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Certificates/IdCardPrint')
            ->where('template.id', $custom->id)
            ->where('template.style', 'landscape_smart')
            ->where('template.cards_per_row', 2)
            ->has('students', 1)
            ->where('students.0.roll_number', '21')
        );

    // Update template
    $this->actingAs($admin)
        ->put("/admin/certificates/id-cards/templates/{$custom->id}", [
            'name' => 'Landscape Smart ID Updated',
            'style' => 'landscape_smart',
            'orientation' => 'landscape',
            'header_title_en' => 'STUDENT ID',
            'header_title_bn' => 'পরিচয়পত্র',
            'accent_color' => '#1e3a8a',
            'cards_per_row' => 2,
            'show_photo' => true,
            'authority_label_en' => 'Principal',
            'authority_label_bn' => 'অধ্যক্ষ',
            'is_default' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($custom->fresh()->name)->toBe('Landscape Smart ID Updated');
});

it('manages fee receipt templates, enriches money receipt previews, and prints customized receipts', function () {
    $institution = makeInstitution(['name_en' => 'Rajshahi Collegiate School']);
    $class = makeClass($institution);
    $student = makeStudent($institution, [
        'class_id' => $class->id,
        'father_name_en' => 'Md. Anwar Hossain',
    ]);
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    $this->actingAs($admin)
        ->post('/admin/fees/invoices', [
            'fee_type' => 'exam_fee',
            'title_en' => 'Half Yearly Exam Fee',
            'amount' => 1200,
            'due_date' => '2026-06-25',
            'target_scope' => 'student',
            'student_id' => $student->id,
        ])
        ->assertSessionHasNoErrors();

    $invoice = FeeInvoice::query()->firstOrFail();

    $this->actingAs($admin)
        ->post('/admin/fees/payments', [
            'student_id' => $student->id,
            'fee_invoice_id' => $invoice->id,
            'amount' => 1200,
            'payment_method' => 'nagad',
            'reference_number' => 'NG442211',
            'paid_at' => '2026-06-20',
        ])
        ->assertSessionHasNoErrors();

    $payment = FeePayment::query()->firstOrFail();

    // Index includes default receipt template & full preview fields for recentPayments
    $this->actingAs($admin)
        ->get('/admin/fees/invoices')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Fees/Invoices/Index')
            ->has('receiptTemplates', 1)
            ->where('school.name_en', 'Rajshahi Collegiate School')
            ->has('recentPayments', 1)
            ->where('recentPayments.0.student.father_name_en', 'Md. Anwar Hossain')
            ->where('recentPayments.0.invoice.invoice_number', $invoice->invoice_number)
        );

    // Create custom modern triple-copy receipt template
    $this->actingAs($admin)
        ->post('/admin/fees/receipt-templates', [
            'name' => 'Triple Copy Modern Fee Voucher',
            'style' => 'modern_voucher',
            'header_title_en' => 'FEE VOUCHER',
            'header_title_bn' => 'ফি ভাউচার',
            'sub_header_en' => 'Accounts Counter',
            'accent_color' => '#7c3aed',
            'copy_mode' => 'triple',
            'show_logo' => true,
            'show_watermark' => true,
            'show_father_name' => true,
            'show_invoice_breakdown' => true,
            'show_balance_due' => true,
            'show_amount_in_words' => true,
            'show_collected_by' => true,
            'footer_note_en' => 'Non-refundable fee deposit.',
            'officer_title_en' => 'Cashier',
            'officer_title_bn' => 'ক্যাশিয়ার',
            'authority_title_en' => 'Headmaster',
            'authority_title_bn' => 'প্রধান শিক্ষক',
            'is_default' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $tpl = FeeReceiptTemplate::query()->where('name', 'Triple Copy Modern Fee Voucher')->firstOrFail();
    expect($tpl->is_default)->toBeTrue()
        ->and(FeeReceiptTemplate::query()->where('is_default', true)->count())->toBe(1);

    // Print receipt honors requested/default template
    $this->actingAs($admin)
        ->get("/admin/fees/payments/{$payment->id}/receipt?template_id={$tpl->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Fees/ReceiptPrint')
            ->where('template.id', $tpl->id)
            ->where('template.style', 'modern_voucher')
            ->where('template.copy_mode', 'triple')
            ->where('payment.receipt_number', $payment->receipt_number)
            ->where('school.name_en', 'Rajshahi Collegiate School')
        );
});

it('manages custom templates across certificates, transcripts/pdf, question papers, seat plans, and routines', function () {
    $institution = makeInstitution(['name_en' => 'Sylhet Govt. Pilot High School']);
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $subject = makeSubject($institution, ['class_level' => $class->class_level, 'code' => 'ENG-101']);
    $exam = makeExam($institution, $session->id);
    $student = makeStudent($institution, ['class_id' => $class->id, 'session_id' => $session->id, 'roll_number' => '15']);
    makeMark($exam, $subject, $student, 84);

    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // 1. Central Templates Hub auto-provisions all 5 DocumentTemplate families
    $this->actingAs($admin)
        ->get('/admin/templates')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Templates/Index')
            ->has('templatesByType.certificate', 1)
            ->has('templatesByType.transcript', 1)
            ->has('templatesByType.question_paper', 1)
            ->has('templatesByType.seat_plan', 1)
            ->has('templatesByType.class_routine', 1)
        );

    // 2. Create custom Certificate template & print TC with it
    $this->actingAs($admin)
        ->post('/admin/document-templates', [
            'document_type' => DocumentTemplate::TYPE_CERTIFICATE,
            'name' => 'Modern Royal Crest Certificate',
            'style' => 'modern',
            'header_title_en' => 'TRANSFER CERTIFICATE',
            'header_title_bn' => 'বিদ্যালয় পরিত্যাগের ছাড়পত্র',
            'accent_color' => '#0f766e',
            'layout_mode' => 'standard',
            'cards_per_row' => 1,
            'show_logo' => true,
            'show_watermark' => true,
            'show_seal' => true,
            'show_photo' => true,
            'show_bilingual' => true,
            'show_parents' => true,
            'left_signature_label' => 'Office Clerk',
            'right_signature_label' => 'Headmaster',
            'is_default' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $certTpl = DocumentTemplate::query()->where('name', 'Modern Royal Crest Certificate')->firstOrFail();

    $this->actingAs($admin)
        ->get("/admin/certificates/students/{$student->id}/print?type=tc&template_id={$certTpl->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Certificates/DocumentPrint')
            ->where('template.id', $certTpl->id)
            ->where('template.style', 'modern')
            ->where('template.show_photo', true)
        );

    // 3. Create custom Transcript template & verify ReportCard page + DomPDF download
    $this->actingAs($admin)
        ->post('/admin/document-templates', [
            'document_type' => DocumentTemplate::TYPE_TRANSCRIPT,
            'name' => 'Modern Institutional Transcript PDF',
            'style' => 'modern',
            'header_title_en' => 'OFFICIAL MARKSHEET',
            'accent_color' => '#4338ca',
            'layout_mode' => 'standard',
            'cards_per_row' => 1,
            'show_logo' => true,
            'show_watermark' => true,
            'show_seal' => true,
            'show_bilingual' => true,
            'show_parents' => true,
            'left_signature_label' => 'Controller',
            'right_signature_label' => 'Principal',
            'is_default' => true,
        ])
        ->assertSessionHasNoErrors();

    $transTpl = DocumentTemplate::query()->where('name', 'Modern Institutional Transcript PDF')->firstOrFail();

    $this->actingAs($admin)
        ->get("/admin/results/{$exam->id}/students/{$student->id}?template_id={$transTpl->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Results/ReportCard')
            ->where('template.id', $transTpl->id)
            ->where('pdfHref', "/admin/results/{$exam->id}/students/{$student->id}/pdf?template_id={$transTpl->id}")
        );

    $pdfResponse = $this->actingAs($admin)
        ->get("/admin/results/{$exam->id}/students/{$student->id}/pdf?template_id={$transTpl->id}")
        ->assertSuccessful();
    expect($pdfResponse->headers->get('content-type'))->toContain('pdf');

    // 4. Question Paper, Seat Plan, and Routine pages expose templates cleanly
    $paper = QuestionPaper::forceCreate([
        'institution_id' => $institution->id,
        'exam_id' => $exam->id,
        'subject_id' => $subject->id,
        'class_id' => $class->id,
        'submitted_by' => $admin->id,
        'title_en' => 'Half Yearly English 1st Paper',
        'language' => 'en',
        'full_marks' => 100,
        'status' => QuestionPaper::STATUS_APPROVED,
        'print_layout' => 'single',
    ]);

    $this->actingAs($admin)
        ->get('/admin/question-papers')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/QuestionPapers/Index')
            ->has('templates', 1)
            ->has('papers.data', 1)
        );

    $this->actingAs($admin)
        ->get("/admin/question-papers/{$paper->id}/print")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Exams/QuestionPaperPrint')
            ->has('template')
        );

    $this->actingAs($admin)
        ->get('/admin/exams/schedules')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Exams/Schedules')
            ->has('seatPlanTemplates', 1)
            ->has('seatPlanStudents', 1)
        );

    $this->actingAs($admin)
        ->get('/admin/exams/seat-plan')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Exams/SeatPlanPrint')
            ->has('template')
        );

    $this->actingAs($admin)
        ->get('/admin/routines')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Routines/Index')
            ->has('routineTemplates', 1)
            ->has('template')
        );
});

it('supports optional student photo on create/edit and reflects it in student list, admit card, and ID card', function () {
    Storage::fake('public');

    $institution = makeInstitution();
    $session = makeAcademicSession();
    $class = makeClass($institution);
    $exam = makeExam($institution, $session->id);
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // 1. Creating a student WITHOUT a photo (optional primary case) succeeds
    $this->actingAs($admin)
        ->post('/admin/students', [
            'name_en' => 'No Photo Student',
            'name_bn' => 'ছবি ছাড়া শিক্ষার্থী',
            'gender' => 'male',
            'session_id' => $session->id,
            'class_id' => $class->id,
            'roll_number' => '101',
            'is_active' => 1,
        ])
        ->assertRedirect('/admin/students')
        ->assertSessionHasNoErrors();

    $noPhotoStudent = \App\Models\Student::query()->where('roll_number', '101')->firstOrFail();
    expect($noPhotoStudent->photo_path)->toBeNull()
        ->and($noPhotoStudent->photoUrl())->toBeNull();

    // 2. Creating a student WITH a photo stores it and shows it across list, admit card, and ID card
    $this->actingAs($admin)
        ->post('/admin/students', [
            'name_en' => 'Photo Student',
            'name_bn' => 'ছবিসহ শিক্ষার্থী',
            'gender' => 'female',
            'session_id' => $session->id,
            'class_id' => $class->id,
            'roll_number' => '102',
            'photo' => UploadedFile::fake()->image('student.jpg', 300, 300),
            'is_active' => 1,
        ])
        ->assertRedirect('/admin/students')
        ->assertSessionHasNoErrors();

    $photoStudent = \App\Models\Student::query()->where('roll_number', '102')->firstOrFail();
    expect($photoStudent->photo_path)->not->toBeNull()
        ->and(Storage::disk('public')->exists($photoStudent->photo_path))->toBeTrue();

    // Student list includes photo_url & photo
    $this->actingAs($admin)
        ->get('/admin/students')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Students/Index')
            ->where('students.data.0.photo_url', $photoStudent->photoUrl())
            ->where('students.data.0.photo', $photoStudent->photoUrl())
        );

    // Admit card print reflects student photo_url
    $this->actingAs($admin)
        ->get("/admin/admit-cards/print?exam_id={$exam->id}&student_id={$photoStudent->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Exams/AdmitCardPrint')
            ->where('cards.0.photo_url', $photoStudent->photoUrl())
            ->where('template.show_photo', true)
        );

    // ID card print reflects student photo_url
    $this->actingAs($admin)
        ->get("/admin/certificates/id-cards/print?student_id={$photoStudent->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Certificates/IdCardPrint')
            ->where('students.0.photo_url', $photoStudent->photoUrl())
            ->where('template.show_photo', true)
        );
});

it('supports optional teacher photo on create/edit and reflects it in teacher list and profile', function () {
    Storage::fake('public');

    makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN]);

    // 1. Creating a teacher WITHOUT a photo succeeds
    $this->actingAs($admin)
        ->post('/admin/teachers', [
            'name_en' => 'No Photo Teacher',
            'name_bn' => 'ছবি ছাড়া শিক্ষক',
            'designation' => 'Assistant Teacher',
            'gender' => 'Male',
            'is_active' => 1,
        ])
        ->assertRedirect('/admin/teachers')
        ->assertSessionHasNoErrors();

    $noPhotoTeacher = \App\Models\Teacher::query()->where('name_en', 'No Photo Teacher')->firstOrFail();
    expect($noPhotoTeacher->photo_path)->toBeNull()
        ->and($noPhotoTeacher->photoUrl())->toBeNull();

    // 2. Creating a teacher WITH a photo stores it and exposes it on index and profile show
    $this->actingAs($admin)
        ->post('/admin/teachers', [
            'name_en' => 'Photo Teacher',
            'name_bn' => 'ছবিসহ শিক্ষক',
            'designation' => 'Senior Teacher',
            'gender' => 'Female',
            'photo' => UploadedFile::fake()->image('teacher.jpg', 300, 300),
            'is_active' => 1,
        ])
        ->assertRedirect('/admin/teachers')
        ->assertSessionHasNoErrors();

    $photoTeacher = \App\Models\Teacher::query()->where('name_en', 'Photo Teacher')->firstOrFail();
    expect($photoTeacher->photo_path)->not->toBeNull()
        ->and(Storage::disk('public')->exists($photoTeacher->photo_path))->toBeTrue();

    $this->actingAs($admin)
        ->get('/admin/teachers')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Teachers/Index')
            ->where('teachers.data.0.photo_url', $photoTeacher->photoUrl())
            ->where('teachers.data.0.photo', $photoTeacher->photoUrl())
        );

    $this->actingAs($admin)
        ->get("/admin/teachers/{$photoTeacher->id}")
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Teachers/Show')
            ->where('teacher.photo_url', $photoTeacher->photoUrl())
            ->where('teacher.name_en', 'Photo Teacher')
        );
});

it('excludes admin role from user filter/list and blocks changing or deleting admin role', function () {
    makeInstitution();
    $admin = User::factory()->create(['role' => UserRole::ADMIN, 'phone' => '01700000001']);
    $otherAdmin = User::factory()->create(['role' => UserRole::ADMIN, 'phone' => '01700000002']);
    $staff = User::factory()->create(['role' => UserRole::STAFF, 'phone' => '01700000003']);

    // Index hides admin accounts and omits admin from assignable/filter roles
    $this->actingAs($admin)
        ->get('/admin/users')
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Users')
            ->has('users', 1)
            ->where('users.0.id', $staff->id)
            ->where('roles', fn ($roles) => ! collect($roles)->pluck('value')->contains('admin'))
        );

    // Cannot create a new admin user via user management
    $this->actingAs($admin)
        ->post('/admin/users', [
            'name' => 'Sneaky Admin',
            'phone' => '01700000004',
            'role' => 'admin',
            'password' => 'secretpass123',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('role');

    // Cannot promote an existing user to admin
    $this->actingAs($admin)
        ->put("/admin/users/{$staff->id}", [
            'name' => $staff->name,
            'phone' => $staff->phone,
            'role' => 'admin',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('role');
    expect($staff->fresh()->role)->toBe(UserRole::STAFF);

    // Cannot modify, toggle, or delete another admin account
    $this->actingAs($admin)
        ->put("/admin/users/{$otherAdmin->id}", [
            'name' => 'Changed',
            'phone' => $otherAdmin->phone,
            'role' => 'teacher',
            'is_active' => true,
        ])
        ->assertSessionHasErrors('role');
    expect($otherAdmin->fresh()->role)->toBe(UserRole::ADMIN);

    $this->actingAs($admin)
        ->patch("/admin/users/{$otherAdmin->id}/toggle")
        ->assertSessionHasErrors('user');

    $this->actingAs($admin)
        ->delete("/admin/users/{$otherAdmin->id}")
        ->assertSessionHasErrors('user');
    expect(User::query()->find($otherAdmin->id))->not->toBeNull();
});
