<?php

use App\Http\Controllers\AcademicSessionController;
use App\Http\Controllers\AdmissionController;
use App\Http\Controllers\AdmitCardController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CertificateController;
use App\Http\Controllers\DocumentTemplateController;
use App\Http\Controllers\ClassesAndSectionController;
use App\Http\Controllers\ClassRoutineController;
use App\Http\Controllers\CommunicationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExamController;
use App\Http\Controllers\ExamScheduleController;
use App\Http\Controllers\FeeInvoiceController;
use App\Http\Controllers\FeePaymentController;
use App\Http\Controllers\FeeStructureController;
use App\Http\Controllers\HomeworkController;
use App\Http\Controllers\LeaveRequestController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\NoticeController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QuestionPaperController;
use App\Http\Controllers\ResultController;
use App\Http\Controllers\SchoolHolidayController;
use App\Http\Controllers\SchoolProfileController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\SubjectController;
use App\Http\Controllers\SyllabusController;
use App\Http\Controllers\TeacherController;
use App\Http\Controllers\UserManagementController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function (Request $request) {
    if ($user = $request->user()) {
        return redirect($user->dashboardRoute());
    }

    return redirect()->route('login');
})->name('home');

Route::post('/locale', [LocaleController::class, 'update'])->name('locale.update');

Route::middleware('guest')->group(function (): void {
    Route::get('/login', [AuthController::class, 'create'])->name('login');
    Route::post('/login', [AuthController::class, 'store']);
});

Route::middleware('auth')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'destroy'])->name('logout');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    // Notifications (shared across all authenticated roles)
    Route::get('/notifications', [DashboardController::class, 'notifications'])->name('notifications.index');
    Route::post('/notifications/{notification}/read', [UserManagementController::class, 'markNotificationRead'])->name('notifications.read');
    Route::post('/notifications/read-all', [UserManagementController::class, 'markAllNotificationsRead'])->name('notifications.read-all');

    // Institutional Notice Board
    Route::get('/notices', [NoticeController::class, 'index'])->name('notices');
    Route::get('/notices/{slug}', [NoticeController::class, 'show'])->name('notices.show');
    Route::get('/notices/{slug}/download', [NoticeController::class, 'downloadNoticeAttachment'])->name('notices.download');

    // Academic Syllabuses
    Route::get('/syllabus', [SyllabusController::class, 'portalIndex'])->name('syllabus');
    Route::get('/syllabus/{syllabus}/download', [SyllabusController::class, 'download'])->name('syllabus.download');

    // System Administrator strictly restricted routes
    Route::middleware('role:admin')->group(function (): void {
        Route::get('/admin/dashboard', [DashboardController::class, 'show'])->name('admin.dashboard');

        Route::get('/admin/users', [DashboardController::class, 'users'])->name('admin.users');
        Route::post('/admin/users', [UserManagementController::class, 'store'])->name('admin.users.store');
        Route::put('/admin/users/{user}', [UserManagementController::class, 'update'])->name('admin.users.update');
        Route::patch('/admin/users/{user}/toggle', [UserManagementController::class, 'toggleStatus'])->name('admin.users.toggle');
        Route::delete('/admin/users/{user}', [UserManagementController::class, 'destroy'])->name('admin.users.destroy');

        Route::get('/admin/activity', [DashboardController::class, 'activity'])->name('admin.activity');
        Route::get('/admin/settings', [DashboardController::class, 'settings'])->name('admin.settings');
        Route::put('/admin/settings', [SchoolProfileController::class, 'update'])->name('admin.settings.update');
        Route::put('/admin/settings/system', [UserManagementController::class, 'updateSystemSettings'])->name('admin.settings.system');
        Route::get('/admin/notifications', [DashboardController::class, 'notifications'])->name('admin.notifications');

        Route::get('/admin/settings/school', [SchoolProfileController::class, 'edit'])->name('admin.settings.school.edit');
        Route::put('/admin/settings/school', [SchoolProfileController::class, 'update'])->name('admin.settings.school.update');
        Route::get('/admin/settings/zkteco', [AttendanceController::class, 'zktecoSettingsPage'])->name('admin.settings.zkteco');
        Route::post('/admin/attendance/zkteco/settings', [AttendanceController::class, 'saveZktecoSettings'])->name('admin.attendance.zkteco.settings');
        Route::post('/admin/attendance/zkteco/test', [AttendanceController::class, 'testZktecoConnection'])->name('admin.attendance.zkteco.test');
        Route::post('/admin/attendance/zkteco/sync', [AttendanceController::class, 'syncZktecoAttendance'])->name('admin.attendance.zkteco.sync');
        Route::post('/admin/attendance/zkteco/import', [AttendanceController::class, 'importZktecoFile'])->name('admin.attendance.zkteco.import');

        // Communication (SMS & Custom Email Broadcast, Templates, Settings)
        Route::get('/admin/communication/messages', [CommunicationController::class, 'index'])->name('admin.communication.index');
        Route::post('/admin/communication/messages/send', [CommunicationController::class, 'send'])->name('admin.communication.send');
        Route::post('/admin/communication/templates', [CommunicationController::class, 'storeTemplate'])->name('admin.communication.templates.store');
        Route::put('/admin/communication/templates/{template}', [CommunicationController::class, 'updateTemplate'])->name('admin.communication.templates.update');
        Route::delete('/admin/communication/templates/{template}', [CommunicationController::class, 'destroyTemplate'])->name('admin.communication.templates.destroy');
        Route::put('/admin/communication/settings', [CommunicationController::class, 'updateSettings'])->name('admin.communication.settings.update');
    });

    // Academic, Examination & Operations Management (Admin + Headmaster)
    Route::middleware('role:admin,headmaster')->group(function (): void {
        Route::resource('/admin/academic-sessions', AcademicSessionController::class)
            ->names([
                'index' => 'admin.academic-sessions.index',
                'create' => 'admin.academic-sessions.create',
                'store' => 'admin.academic-sessions.store',
                'edit' => 'admin.academic-sessions.edit',
                'update' => 'admin.academic-sessions.update',
                'destroy' => 'admin.academic-sessions.destroy',
            ])
            ->except(['show']);

        Route::resource('/admin/classes-and-sections', ClassesAndSectionController::class)
            ->names([
                'index' => 'admin.classes-and-sections.index',
                'create' => 'admin.classes-and-sections.create',
                'store' => 'admin.classes-and-sections.store',
                'edit' => 'admin.classes-and-sections.edit',
                'update' => 'admin.classes-and-sections.update',
                'destroy' => 'admin.classes-and-sections.destroy',
            ])
            ->except(['show']);

        Route::resource('/admin/students', StudentController::class)
            ->names([
                'index' => 'admin.students.index',
                'create' => 'admin.students.create',
                'store' => 'admin.students.store',
                'show' => 'admin.students.show',
                'edit' => 'admin.students.edit',
                'update' => 'admin.students.update',
                'destroy' => 'admin.students.destroy',
            ]);

        Route::get('/admin/admissions', [AdmissionController::class, 'index'])->name('admin.admissions.index');
        Route::get('/admin/admissions/create', [AdmissionController::class, 'create'])->name('admin.admissions.create');
        Route::post('/admin/admissions', [AdmissionController::class, 'store'])->name('admin.admissions.store');
        Route::put('/admin/admissions/settings', [AdmissionController::class, 'updateSettings'])->name('admin.admissions.settings');
        Route::get('/admin/admissions/blank-form/print', [AdmissionController::class, 'printBlankForm'])->name('admin.admissions.blank.print');
        Route::get('/admin/admissions/blank-form/pdf', [AdmissionController::class, 'downloadBlankFormPdf'])->name('admin.admissions.blank.pdf');
        Route::get('/admin/admissions/circular/pdf', [AdmissionController::class, 'downloadCircularPdf'])->name('admin.admissions.circular.pdf');
        Route::get('/admin/admissions/{admission}/edit', [AdmissionController::class, 'edit'])->name('admin.admissions.edit');
        Route::put('/admin/admissions/{admission}', [AdmissionController::class, 'update'])->name('admin.admissions.update');
        Route::delete('/admin/admissions/{admission}', [AdmissionController::class, 'destroy'])->name('admin.admissions.destroy');
        Route::post('/admin/admissions/{admission}/enroll', [AdmissionController::class, 'enroll'])->name('admin.admissions.enroll');
        Route::get('/admin/admissions/{admission}/print', [AdmissionController::class, 'printApplication'])->name('admin.admissions.print');
        Route::get('/admin/admissions/{admission}/pdf', [AdmissionController::class, 'downloadApplicationPdf'])->name('admin.admissions.pdf');

        Route::resource('/admin/teachers', TeacherController::class)
            ->names([
                'index' => 'admin.teachers.index',
                'create' => 'admin.teachers.create',
                'store' => 'admin.teachers.store',
                'show' => 'admin.teachers.show',
                'edit' => 'admin.teachers.edit',
                'update' => 'admin.teachers.update',
                'destroy' => 'admin.teachers.destroy',
            ]);

        Route::resource('/admin/subjects', SubjectController::class)
            ->names([
                'index' => 'admin.subjects.index',
                'create' => 'admin.subjects.create',
                'store' => 'admin.subjects.store',
                'edit' => 'admin.subjects.edit',
                'update' => 'admin.subjects.update',
                'destroy' => 'admin.subjects.destroy',
            ])
            ->except(['show']);

        // Exam schedules & Seat Plan
        Route::get('/admin/exams/schedules', [ExamScheduleController::class, 'index'])->name('admin.exams.schedules.index');
        Route::post('/admin/exams/schedules', [ExamScheduleController::class, 'store'])->name('admin.exams.schedules.store');
        Route::delete('/admin/exams/schedules/{examSchedule}', [ExamScheduleController::class, 'destroy'])->name('admin.exams.schedules.destroy');
        Route::get('/admin/exams/seat-plan', [ExamScheduleController::class, 'seatPlan'])->name('admin.exams.seat-plan');

        Route::resource('/admin/exams', ExamController::class)
            ->names([
                'index' => 'admin.exams.index',
                'create' => 'admin.exams.create',
                'store' => 'admin.exams.store',
                'edit' => 'admin.exams.edit',
                'update' => 'admin.exams.update',
                'destroy' => 'admin.exams.destroy',
            ])
            ->except(['show']);

        Route::get('/admin/exams/{exam}/marks', [ExamController::class, 'marks'])->name('admin.exams.marks');
        Route::post('/admin/exams/{exam}/marks', [ExamController::class, 'updateMarks']);

        // Admit Cards & Configurable Templates
        Route::get('/admin/admit-cards', [AdmitCardController::class, 'index'])->name('admin.admit-cards.index');
        Route::get('/admin/admit-cards/print', [AdmitCardController::class, 'print'])->name('admin.admit-cards.print');
        Route::post('/admin/admit-cards/templates', [AdmitCardController::class, 'storeTemplate'])->name('admin.admit-cards.templates.store');
        Route::put('/admin/admit-cards/templates/{template}', [AdmitCardController::class, 'updateTemplate'])->name('admin.admit-cards.templates.update');
        Route::delete('/admin/admit-cards/templates/{template}', [AdmitCardController::class, 'destroyTemplate'])->name('admin.admit-cards.templates.destroy');

        // Question Paper Bank, Moderation & Print Studio
        Route::get('/admin/question-papers', [QuestionPaperController::class, 'adminIndex'])->name('admin.question-papers.index');
        Route::get('/admin/question-papers/create', [QuestionPaperController::class, 'create'])->name('admin.question-papers.create');
        Route::post('/admin/question-papers', [QuestionPaperController::class, 'store'])->name('admin.question-papers.store');
        Route::get('/admin/question-papers/{questionPaper}/edit', [QuestionPaperController::class, 'edit'])->name('admin.question-papers.edit');
        Route::put('/admin/question-papers/{questionPaper}', [QuestionPaperController::class, 'update'])->name('admin.question-papers.update');
        Route::post('/admin/question-papers/{questionPaper}/review', [QuestionPaperController::class, 'review'])->name('admin.question-papers.review');
        Route::get('/admin/question-papers/{questionPaper}/print', [QuestionPaperController::class, 'print'])->name('admin.question-papers.print');
        Route::get('/admin/question-papers/{questionPaper}/attachment', [QuestionPaperController::class, 'downloadAttachment'])->name('admin.question-papers.attachment');
        Route::delete('/admin/question-papers/{questionPaper}', [QuestionPaperController::class, 'destroy'])->name('admin.question-papers.destroy');

        // Results
        Route::get('/admin/results', [ResultController::class, 'index'])->name('admin.results.index');
        Route::get('/admin/results/{exam}', [ResultController::class, 'show'])->name('admin.results.show');
        Route::get('/admin/results/{exam}/students/{student}', [ResultController::class, 'reportCard'])->name('admin.results.report-card');
        Route::get('/admin/results/{exam}/students/{student}/pdf', [ResultController::class, 'reportCardPdf'])->name('admin.results.report-card.pdf');

        // Attendance
        Route::get('/admin/attendance', [AttendanceController::class, 'index'])->name('admin.attendance.index');
        Route::post('/admin/attendance', [AttendanceController::class, 'store'])->name('admin.attendance.store');

        // Routines, Holidays, Leaves, Homework, Certificates & ID Cards
        Route::get('/admin/routines', [ClassRoutineController::class, 'index'])->name('admin.routines.index');
        Route::post('/admin/routines', [ClassRoutineController::class, 'store'])->name('admin.routines.store');
        Route::delete('/admin/routines/{routine}', [ClassRoutineController::class, 'destroy'])->name('admin.routines.destroy');

        Route::get('/admin/holidays', [SchoolHolidayController::class, 'index'])->name('admin.holidays.index');
        Route::post('/admin/holidays', [SchoolHolidayController::class, 'store'])->name('admin.holidays.store');
        Route::post('/admin/holidays/seed-bd', [SchoolHolidayController::class, 'seedBangladeshiDefaults'])->name('admin.holidays.seed-bd');
        Route::delete('/admin/holidays/{holiday}', [SchoolHolidayController::class, 'destroy'])->name('admin.holidays.destroy');

        Route::get('/admin/leaves', [LeaveRequestController::class, 'adminIndex'])->name('admin.leaves.index');
        Route::post('/admin/leaves/{leaveRequest}/review', [LeaveRequestController::class, 'review'])->name('admin.leaves.review');

        Route::get('/admin/homework', [HomeworkController::class, 'index'])->name('admin.homework.index');
        Route::post('/admin/homework', [HomeworkController::class, 'store'])->name('admin.homework.store');
        Route::get('/admin/homework/{homework}/download', [HomeworkController::class, 'download'])->name('admin.homework.download');
        Route::delete('/admin/homework/{homework}', [HomeworkController::class, 'destroy'])->name('admin.homework.destroy');

        Route::get('/admin/certificates', [CertificateController::class, 'index'])->name('admin.certificates.index');
        Route::get('/admin/certificates/id-cards/print', [CertificateController::class, 'printIdCards'])->name('admin.certificates.id-cards');
        Route::post('/admin/certificates/id-cards/templates', [CertificateController::class, 'storeIdCardTemplate'])->name('admin.certificates.id-cards.templates.store');
        Route::put('/admin/certificates/id-cards/templates/{template}', [CertificateController::class, 'updateIdCardTemplate'])->name('admin.certificates.id-cards.templates.update');
        Route::delete('/admin/certificates/id-cards/templates/{template}', [CertificateController::class, 'destroyIdCardTemplate'])->name('admin.certificates.id-cards.templates.destroy');
        Route::get('/admin/certificates/students/{student}/print', [CertificateController::class, 'printCertificate'])->name('admin.certificates.student');

        // Unified Print & Document Templates Hub & Studio CRUD
        Route::get('/admin/templates', [DocumentTemplateController::class, 'index'])->name('admin.templates.index');
        Route::post('/admin/document-templates', [DocumentTemplateController::class, 'store'])->name('admin.document-templates.store');
        Route::put('/admin/document-templates/{template}', [DocumentTemplateController::class, 'update'])->name('admin.document-templates.update');
        Route::delete('/admin/document-templates/{template}', [DocumentTemplateController::class, 'destroy'])->name('admin.document-templates.destroy');

        // Fees
        Route::resource('/admin/fees/structures', FeeStructureController::class)
            ->names([
                'index' => 'admin.fees.structures.index',
                'create' => 'admin.fees.structures.create',
                'store' => 'admin.fees.structures.store',
                'edit' => 'admin.fees.structures.edit',
                'update' => 'admin.fees.structures.update',
                'destroy' => 'admin.fees.structures.destroy',
            ])
            ->except(['show'])
            ->parameters(['structures' => 'structure']);

        Route::get('/admin/fees/invoices', [FeeInvoiceController::class, 'index'])->name('admin.fees.invoices.index');
        Route::post('/admin/fees/invoices', [FeeInvoiceController::class, 'storeManual'])->name('admin.fees.invoices.store');
        Route::post('/admin/fees/invoices/generate', [FeeInvoiceController::class, 'generate'])->name('admin.fees.invoices.generate');
        Route::post('/admin/fees/invoices/{invoice}/waiver', [FeeInvoiceController::class, 'applyWaiver'])->name('admin.fees.invoices.waiver');
        Route::post('/admin/fees/payments', [FeePaymentController::class, 'store'])->name('admin.fees.payments.store');
        Route::get('/admin/fees/payments/{payment}/receipt', [FeeInvoiceController::class, 'receipt'])->name('admin.fees.payments.receipt');
        Route::post('/admin/fees/receipt-templates', [FeeInvoiceController::class, 'storeReceiptTemplate'])->name('admin.fees.receipt-templates.store');
        Route::put('/admin/fees/receipt-templates/{template}', [FeeInvoiceController::class, 'updateReceiptTemplate'])->name('admin.fees.receipt-templates.update');
        Route::delete('/admin/fees/receipt-templates/{template}', [FeeInvoiceController::class, 'destroyReceiptTemplate'])->name('admin.fees.receipt-templates.destroy');

        Route::get('/admin/posts/{type}', [PostController::class, 'index'])->name('admin.posts.index');
        Route::get('/admin/posts/{type}/create', [PostController::class, 'create'])->name('admin.posts.create');
        Route::post('/admin/posts/{type}', [PostController::class, 'store'])->name('admin.posts.store');
        Route::get('/admin/posts/{type}/{post}/edit', [PostController::class, 'edit'])->name('admin.posts.edit');
        Route::put('/admin/posts/{type}/{post}', [PostController::class, 'update'])->name('admin.posts.update');
        Route::delete('/admin/posts/{type}/{post}', [PostController::class, 'destroy'])->name('admin.posts.destroy');

        Route::resource('/admin/syllabus', SyllabusController::class)
            ->names([
                'index' => 'admin.syllabus.index',
                'create' => 'admin.syllabus.create',
                'store' => 'admin.syllabus.store',
                'edit' => 'admin.syllabus.edit',
                'update' => 'admin.syllabus.update',
                'destroy' => 'admin.syllabus.destroy',
            ])
            ->except(['show'])
            ->parameters(['syllabus' => 'syllabus']);
    });

    Route::middleware('role:headmaster')->get('/headmaster/dashboard', [DashboardController::class, 'show'])->name('headmaster.dashboard');

    Route::middleware('role:teacher')->group(function (): void {
        Route::get('/teacher/dashboard', [DashboardController::class, 'show'])->name('teacher.dashboard');
        Route::get('/teacher/attendance', [AttendanceController::class, 'index'])->name('teacher.attendance.index');
        Route::post('/teacher/attendance', [AttendanceController::class, 'store'])->name('teacher.attendance.store');
        Route::get('/teacher/exams', [ExamController::class, 'index'])->name('teacher.exams.index');
        Route::get('/teacher/exams/{exam}/marks', [ExamController::class, 'marks'])->name('teacher.exams.marks');
        Route::post('/teacher/exams/{exam}/marks', [ExamController::class, 'updateMarks'])->name('teacher.exams.marks.update');

        Route::get('/teacher/questions', [QuestionPaperController::class, 'teacherIndex'])->name('teacher.questions.index');
        Route::get('/teacher/questions/create', [QuestionPaperController::class, 'create'])->name('teacher.questions.create');
        Route::post('/teacher/questions', [QuestionPaperController::class, 'store'])->name('teacher.questions.store');
        Route::get('/teacher/questions/{questionPaper}/edit', [QuestionPaperController::class, 'edit'])->name('teacher.questions.edit');
        Route::put('/teacher/questions/{questionPaper}', [QuestionPaperController::class, 'update'])->name('teacher.questions.update');
        Route::post('/teacher/questions/{questionPaper}/submit', [QuestionPaperController::class, 'submit'])->name('teacher.questions.submit');
        Route::get('/teacher/questions/{questionPaper}/print', [QuestionPaperController::class, 'print'])->name('teacher.questions.print');
        Route::get('/teacher/questions/{questionPaper}/attachment', [QuestionPaperController::class, 'downloadAttachment'])->name('teacher.questions.attachment');
        Route::delete('/teacher/questions/{questionPaper}', [QuestionPaperController::class, 'destroy'])->name('teacher.questions.destroy');

        Route::get('/teacher/routine', [ClassRoutineController::class, 'teacherRoutine'])->name('teacher.routine');
        Route::get('/teacher/homework', [HomeworkController::class, 'index'])->name('teacher.homework.index');
        Route::post('/teacher/homework', [HomeworkController::class, 'store'])->name('teacher.homework.store');
        Route::get('/teacher/homework/{homework}/download', [HomeworkController::class, 'download'])->name('teacher.homework.download');
        Route::delete('/teacher/homework/{homework}', [HomeworkController::class, 'destroy'])->name('teacher.homework.destroy');
        Route::get('/teacher/leaves', [LeaveRequestController::class, 'portalIndex'])->name('teacher.leaves.index');
        Route::post('/teacher/leaves', [LeaveRequestController::class, 'store'])->name('teacher.leaves.store');
    });

    Route::middleware('role:staff')->group(function (): void {
        Route::get('/staff/dashboard', [DashboardController::class, 'show'])->name('staff.dashboard');
        Route::get('/staff/leaves', [LeaveRequestController::class, 'portalIndex'])->name('staff.leaves.index');
        Route::post('/staff/leaves', [LeaveRequestController::class, 'store'])->name('staff.leaves.store');
    });

    Route::middleware('role:student')->group(function (): void {
        Route::get('/student/dashboard', [DashboardController::class, 'show'])->name('student.dashboard');
        Route::get('/student/results', [ResultController::class, 'studentIndex'])->name('student.results.index');
        Route::get('/student/results/{exam}', [ResultController::class, 'studentShow'])->name('student.results.show');
        Route::get('/student/results/{exam}/pdf', [ResultController::class, 'studentPdf'])->name('student.results.pdf');
        Route::get('/student/admit-cards', [AdmitCardController::class, 'studentIndex'])->name('student.admit-cards.index');
        Route::get('/student/admit-cards/{exam}/print', [AdmitCardController::class, 'studentPrint'])->name('student.admit-cards.print');
        Route::get('/student/fees', [FeeInvoiceController::class, 'studentIndex'])->name('student.fees.index');
        Route::get('/student/fees/payments/{payment}/receipt', [FeeInvoiceController::class, 'receipt'])->name('student.fees.receipt');
        Route::get('/student/routine', [ClassRoutineController::class, 'studentRoutine'])->name('student.routine');
        Route::get('/student/homework', [HomeworkController::class, 'index'])->name('student.homework.index');
        Route::get('/student/homework/{homework}/download', [HomeworkController::class, 'download'])->name('student.homework.download');
        Route::get('/student/leaves', [LeaveRequestController::class, 'portalIndex'])->name('student.leaves.index');
        Route::post('/student/leaves', [LeaveRequestController::class, 'store'])->name('student.leaves.store');
    });

    Route::middleware('role:parent')->group(function (): void {
        Route::get('/parent/dashboard', [DashboardController::class, 'show'])->name('parent.dashboard');
        Route::get('/parent/results', [ResultController::class, 'parentIndex'])->name('parent.results.index');
        Route::get('/parent/children/{student}/results', [ResultController::class, 'parentChildIndex'])->name('parent.results.child');
        Route::get('/parent/children/{student}/results/{exam}', [ResultController::class, 'parentShow'])->name('parent.results.show');
        Route::get('/parent/children/{student}/results/{exam}/pdf', [ResultController::class, 'parentPdf'])->name('parent.results.pdf');
        Route::get('/parent/fees', [FeeInvoiceController::class, 'parentIndex'])->name('parent.fees.index');
        Route::get('/parent/children/{student}/fees', [FeeInvoiceController::class, 'parentChild'])->name('parent.fees.child');
        Route::get('/parent/fees/payments/{payment}/receipt', [FeeInvoiceController::class, 'receipt'])->name('parent.fees.receipt');
        Route::get('/parent/admit-cards', [AdmitCardController::class, 'parentIndex'])->name('parent.admit-cards.index');
        Route::get('/parent/children/{student}/admit-cards/{exam}/print', [AdmitCardController::class, 'parentPrint'])->name('parent.admit-cards.print');
        Route::get('/parent/routine', [ClassRoutineController::class, 'parentRoutine'])->name('parent.routine');
        Route::get('/parent/homework', [HomeworkController::class, 'index'])->name('parent.homework.index');
        Route::get('/parent/homework/{homework}/download', [HomeworkController::class, 'download'])->name('parent.homework.download');
        Route::get('/parent/leaves', [LeaveRequestController::class, 'portalIndex'])->name('parent.leaves.index');
        Route::post('/parent/leaves', [LeaveRequestController::class, 'store'])->name('parent.leaves.store');
    });
});

Route::any('/iclock/cdata', [AttendanceController::class, 'admsWebhook'])->name('attendance.zkteco.adms');
