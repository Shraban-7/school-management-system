<?php

namespace App\Http\Controllers;

use App\Enums\PostType;
use App\Enums\UserRole;
use App\Models\AcademicSession;
use App\Models\ActivityLog;
use App\Models\AttendanceRecord;
use App\Models\ClassesAndSection;
use App\Models\CommunicationLog;
use App\Models\CommunicationSetting;
use App\Models\Exam;
use App\Models\FeeInvoice;
use App\Models\HomeworkAssignment;
use App\Models\Institution;
use App\Models\LeaveRequest;
use App\Models\Post;
use App\Models\QuestionPaper;
use App\Models\Student;
use App\Models\SystemSetting;
use App\Models\Teacher;
use App\Models\User;
use App\Models\UserNotification;
use App\Models\ZktecoDevice;
use App\Services\FeeService;
use App\Services\ResultService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function show(Request $request): Response
    {
        $user = $request->user();

        abort_unless($user?->role instanceof UserRole, 403);

        $data = match ($user->role) {
            UserRole::ADMIN => $this->adminData($user),
            UserRole::HEADMASTER => $this->headmasterData($user),
            UserRole::TEACHER => $this->teacherData($user),
            UserRole::STUDENT => $this->studentData($user),
            UserRole::STAFF => $this->staffData($user),
            UserRole::PARENT => $this->parentData($user),
        };

        return Inertia::render('Dashboard', $data);
    }

    public function users(Request $request): Response
    {
        abort_unless($request->user()?->role === UserRole::ADMIN, 403);

        $users = User::query()
            ->select(['id', 'name', 'email', 'phone', 'role', 'is_active', 'created_at'])
            ->where('role', '!=', UserRole::ADMIN->value)
            ->orderByDesc('created_at')
            ->limit(200)
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'phone' => $u->phone,
                'role' => $u->role?->value,
                'is_active' => (bool) $u->is_active,
                'created_at' => $u->created_at?->toDateTimeString(),
            ]);

        return Inertia::render('Admin/Users', [
            'users' => $users,
            'currentUserId' => $request->user()->id,
            'roles' => collect(UserRole::cases())
                ->reject(fn (UserRole $r) => $r === UserRole::ADMIN || $r === UserRole::PARENT)
                ->values()
                ->map(fn (UserRole $r) => [
                    'value' => $r->value,
                    'label' => $r->title(),
                ])
                ->all(),
            'sidebar' => $this->adminSidebar(),
        ]);
    }

    public function activity(Request $request): Response
    {
        abort_unless($request->user()?->role === UserRole::ADMIN, 403);

        $institutionId = Institution::query()->orderBy('id')->value('id');

        $entries = $institutionId
            ? ActivityLog::query()
                ->where('institution_id', $institutionId)
                ->latest('created_at')
                ->limit(100)
                ->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'actor' => $log->actor_name,
                    'action' => $log->action,
                    'target' => $log->target ?: 'System',
                    'time' => $log->created_at?->diffForHumans() ?? 'Just now',
                    'timestamp' => $log->created_at?->toDateTimeString(),
                    'ip' => $log->ip_address ?: '—',
                ])
            : collect();

        return Inertia::render('Admin/Activity', [
            'sidebar' => $this->adminSidebar(),
            'entries' => $entries,
        ]);
    }

    public function settings(Request $request): Response
    {
        abort_unless($request->user()?->role === UserRole::ADMIN, 403);

        $institution = Institution::current();

        return Inertia::render('Admin/Settings', [
            'sidebar' => $this->adminSidebar(),
            'school' => $institution->toAdminArray(),
            'commSettings' => CommunicationSetting::current()->toSafeArray(),
            'groups' => SystemSetting::allGrouped($institution->id),
        ]);
    }

    public function notifications(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user, 403);

        $institutionId = Institution::query()->orderBy('id')->value('id');

        $items = $institutionId
            ? UserNotification::query()
                ->where('institution_id', $institutionId)
                ->forUser($user)
                ->latest('created_at')
                ->limit(50)
                ->get()
                ->map(fn (UserNotification $n) => [
                    'id' => $n->id,
                    'title' => $n->title,
                    'body' => $n->body,
                    'time' => $n->created_at?->diffForHumans() ?? 'Just now',
                    'level' => match ($n->category) {
                        'leave' => 'warning',
                        'examination' => 'success',
                        'alert' => 'danger',
                        default => 'info',
                    },
                    'read' => $n->read_at !== null,
                    'link_url' => $n->link_url,
                ])
            : collect();

        return Inertia::render('Admin/Notifications', [
            'sidebar' => $this->fullSidebar($user->role?->value ?? 'admin'),
            'items' => $items,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function adminData(User $user): array
    {
        $totalStudents = Student::query()->where('is_active', true)->count();
        $totalTeachers = Teacher::query()->where('is_active', true)->count();
        $totalClasses = ClassesAndSection::query()->count();

        $attendanceSummary = $this->getAttendanceSummary();
        $financeSummary = $this->getFinanceSummary();
        $zktecoSummary = $this->getZktecoSummary();
        $institutionId = Institution::query()->orderBy('id')->value('id');

        $recentActivity = $institutionId
            ? ActivityLog::query()
                ->where('institution_id', $institutionId)
                ->latest('created_at')
                ->limit(8)
                ->get()
                ->map(fn (ActivityLog $a) => [
                    'actor' => $a->actor_name,
                    'action' => $a->action,
                    'target' => $a->target ?: 'System',
                    'time' => $a->created_at?->diffForHumans() ?? 'Recently',
                ])
                ->all()
            : [];

        $unreadNotifications = $institutionId
            ? UserNotification::query()
                ->where('institution_id', $institutionId)
                ->forUser($user)
                ->whereNull('read_at')
                ->count()
            : 0;

        return [
            'role' => 'admin',
            'title' => 'School management',
            'subtitle' => 'Manage academic operations, student attendance, examinations, and fee collections.',
            'stats' => [
                ['label' => 'Total students', 'value' => $totalStudents, 'icon' => 'graduation-cap', 'tone' => 'default', 'href' => '/admin/students'],
                ['label' => 'Teaching staff', 'value' => $totalTeachers, 'icon' => 'briefcase', 'tone' => 'default', 'href' => '/admin/teachers'],
                ['label' => 'Attendance today', 'value' => $attendanceSummary['marked_today'] > 0 ? $attendanceSummary['rate'].'%' : 'Pending', 'icon' => 'check-circle', 'tone' => 'default', 'href' => '/admin/attendance'],
                ['label' => 'Classes & Sections', 'value' => $totalClasses, 'icon' => 'book-open', 'tone' => 'default', 'href' => '/admin/classes-and-sections'],
            ],
            'cards' => [
                [
                    'title' => 'Academic & Exam Workflow',
                    'items' => [
                        ['label' => 'Pending question papers', 'value' => QuestionPaper::query()->where('status', 'submitted')->count().' awaiting review', 'status' => 'warn'],
                        ['label' => 'Pending leave requests', 'value' => LeaveRequest::query()->where('status', 'pending')->count().' pending', 'status' => 'ok'],
                        ['label' => 'Weekly off days', 'value' => 'Friday & Saturday', 'status' => 'ok'],
                    ],
                ],
            ],
            'sidebar' => $this->adminSidebar(),
            'notificationCount' => $unreadNotifications,
            'attendanceSummary' => $attendanceSummary,
            'financeSummary' => $financeSummary,
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'zktecoSummary' => $zktecoSummary,
            'communicationSummary' => $this->getCommunicationSummary(),
            'schoolInfo' => $this->getSchoolInfo(),
            'recentActivity' => $recentActivity,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function headmasterData(User $user): array
    {
        $totalStudents = Student::query()->where('is_active', true)->count();
        $totalTeachers = Teacher::query()->where('is_active', true)->count();
        $totalClasses = ClassesAndSection::query()->count();
        $attendanceSummary = $this->getAttendanceSummary();
        $institutionId = Institution::query()->orderBy('id')->value('id');

        return [
            'role' => 'headmaster',
            'title' => 'School overview',
            'subtitle' => 'Track academic performance, question paper approvals, leaves, and school metrics.',
            'stats' => [
                ['label' => 'Total students', 'value' => $totalStudents, 'icon' => 'graduation-cap', 'tone' => 'default', 'href' => '/admin/students'],
                ['label' => 'Teaching staff', 'value' => $totalTeachers, 'icon' => 'briefcase', 'tone' => 'default', 'href' => '/admin/teachers'],
                ['label' => 'Question papers due', 'value' => QuestionPaper::query()->where('status', 'submitted')->count(), 'icon' => 'pencil', 'tone' => 'warning', 'href' => '/admin/question-papers'],
                ['label' => 'Pending leaves', 'value' => LeaveRequest::query()->where('status', 'pending')->count(), 'icon' => 'calendar', 'tone' => 'default', 'href' => '/admin/leaves'],
            ],
            'cards' => [
                [
                    'title' => 'Quick Academic Controls',
                    'items' => [
                        ['label' => 'Attendance today', 'value' => $attendanceSummary['marked_today'] > 0 ? $attendanceSummary['rate'].'%' : 'Pending', 'status' => $attendanceSummary['marked_today'] > 0 ? 'good' : 'warn'],
                        ['label' => 'Classes & Sections', 'value' => (string) $totalClasses, 'status' => 'ok'],
                    ],
                ],
            ],
            'sidebar' => $this->roleSidebar('headmaster'),
            'notificationCount' => $institutionId ? UserNotification::query()->where('institution_id', $institutionId)->forUser($user)->whereNull('read_at')->count() : 0,
            'attendanceSummary' => $attendanceSummary,
            'financeSummary' => $this->getFinanceSummary(),
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'zktecoSummary' => $this->getZktecoSummary(),
            'communicationSummary' => $this->getCommunicationSummary(),
            'schoolInfo' => $this->getSchoolInfo(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function teacherData(User $user): array
    {
        $totalStudents = Student::query()->where('is_active', true)->count();
        $totalClasses = ClassesAndSection::query()->count();
        $attendanceSummary = $this->getAttendanceSummary();
        $myQuestionsCount = QuestionPaper::query()->where('submitted_by', $user->id)->count();
        $myHomeworkCount = HomeworkAssignment::query()->where('created_by', $user->id)->count();

        return [
            'role' => 'teacher',
            'title' => 'Your academic desk',
            'subtitle' => 'Take attendance, submit & print exam question papers, enter marks, and view routine.',
            'stats' => [
                ['label' => 'My Question Papers', 'value' => $myQuestionsCount, 'icon' => 'pencil', 'tone' => 'accent', 'href' => '/teacher/questions'],
                ['label' => 'Students', 'value' => $totalStudents, 'icon' => 'users', 'tone' => 'success'],
                ['label' => 'Today attendance', 'value' => $attendanceSummary['marked_today'] > 0 ? $attendanceSummary['rate'].'%' : 'Take Now', 'icon' => 'check', 'tone' => 'warning', 'href' => '/teacher/attendance'],
                ['label' => 'Homework Posted', 'value' => $myHomeworkCount, 'icon' => 'book-open', 'href' => '/teacher/homework'],
            ],
            'cards' => [
                [
                    'title' => "Today's summary",
                    'items' => [
                        ['label' => 'Attendance status', 'value' => $attendanceSummary['marked_today'] > 0 ? $attendanceSummary['present'].' Present' : 'Attendance pending', 'status' => $attendanceSummary['marked_today'] > 0 ? 'good' : 'warn'],
                        ['label' => 'Exam question papers', 'value' => QuestionPaper::query()->where('submitted_by', $user->id)->where('status', 'approved')->count().' approved for print', 'status' => 'ok'],
                        ['label' => 'Academic session', 'value' => $this->getSchoolInfo()['session'], 'status' => 'ok'],
                    ],
                ],
            ],
            'sidebar' => $this->roleSidebar('teacher'),
            'notificationCount' => UserNotification::query()->forUser($user)->whereNull('read_at')->count(),
            'attendanceSummary' => $attendanceSummary,
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'schoolInfo' => $this->getSchoolInfo(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function studentData(User $user): array
    {
        $student = Student::where('user_id', $user->id)->with('class')->first();
        $className = $student?->class ? trim($student->class->class_level.' '.$student->class->section_name) : 'Assigned';
        $feesDueLabel = $student
            ? '৳'.number_format((float) app(FeeService::class)->studentDueSummary($student)['total_due'], 0)
            : '—';

        return [
            'role' => 'student',
            'title' => 'Your learning portal',
            'subtitle' => 'View your classes, examination schedules, fee invoices, and syllabus materials.',
            'stats' => [
                ['label' => 'Class / Section', 'value' => $className, 'icon' => 'book-open', 'tone' => 'accent'],
                ['label' => 'Published exams', 'value' => Exam::where('is_published', true)->count(), 'icon' => 'sparkles', 'tone' => 'success', 'href' => '/student/results'],
                ['label' => 'Fees due', 'value' => $feesDueLabel, 'icon' => 'wallet', 'tone' => 'warning', 'href' => '/student/fees'],
                ['label' => 'Notices', 'value' => Post::query()->ofType(PostType::NOTICE)->published()->count(), 'icon' => 'megaphone', 'href' => '/notices'],
            ],
            'cards' => [
                [
                    'title' => 'Academic status',
                    'items' => [
                        ['label' => 'Enrolled class', 'value' => $className],
                        ['label' => 'Current session', 'value' => $this->getSchoolInfo()['session']],
                    ],
                ],
            ],
            'sidebar' => $this->roleSidebar('student'),
            'notificationCount' => 0,
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'schoolInfo' => $this->getSchoolInfo(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function staffData(User $user): array
    {
        $attendanceSummary = $this->getAttendanceSummary();
        $zktecoSummary = $this->getZktecoSummary();

        return [
            'role' => 'staff',
            'title' => 'Operations dashboard',
            'subtitle' => 'Manage day-to-day operations, attendance logs, and school facilities.',
            'stats' => [
                ['label' => 'Students', 'value' => Student::count(), 'icon' => 'users', 'tone' => 'accent', 'href' => '/admin/students'],
                ['label' => 'Attendance today', 'value' => $attendanceSummary['marked_today'] > 0 ? $attendanceSummary['present'].' present' : 'Pending', 'icon' => 'check', 'tone' => 'success', 'href' => '/admin/attendance'],
                ['label' => 'Active notices', 'value' => Post::query()->ofType(PostType::NOTICE)->published()->count(), 'icon' => 'megaphone', 'tone' => 'warning', 'href' => '/notices'],
                ['label' => 'ZKTeco devices', 'value' => $zktecoSummary['total'], 'icon' => 'server', 'href' => '/admin/settings/zkteco'],
            ],
            'cards' => [
                [
                    'title' => 'Operational status',
                    'items' => [
                        ['label' => 'Biometric system', 'value' => $zktecoSummary['online'].' online', 'status' => 'ok'],
                        ['label' => 'Notice board', 'value' => 'Active', 'status' => 'ok'],
                    ],
                ],
            ],
            'sidebar' => $this->roleSidebar('staff'),
            'notificationCount' => 0,
            'attendanceSummary' => $attendanceSummary,
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'zktecoSummary' => $zktecoSummary,
            'schoolInfo' => $this->getSchoolInfo(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function parentData(User $user): array
    {
        $children = $user->children()->with(['class', 'institution'])->get();
        $childIds = $children->pluck('id');

        $attendance = AttendanceRecord::query()
            ->whereIn('student_id', $childIds)
            ->get(['status']);
        $attendanceAvg = $attendance->isNotEmpty()
            ? round($attendance->where('status', 'present')->count() / $attendance->count() * 100).'%'
            : '—';

        $resultService = app(ResultService::class);
        $resultItems = $children->map(function (Student $child) use ($resultService) {
            $exam = Exam::query()
                ->where('institution_id', $child->institution_id)
                ->where('is_published', true)
                ->orderByDesc('start_date')
                ->first();

            if ($exam === null) {
                return ['label' => $child->name_en, 'value' => 'No published exam'];
            }

            $result = $resultService->studentResult($child, $exam);

            $value = match (true) {
                ! $result['has_marks'] => 'No marks yet',
                $result['passed'] === true => 'GPA '.number_format((float) $result['gpa'], 2).' ('.$result['grade'].')',
                default => 'Failed',
            };

            return ['label' => $child->name_en.' — '.$exam->name_en, 'value' => $value];
        });

        $feeService = app(FeeService::class);
        $totalFeesDue = $children->sum(fn (Student $c) => $feeService->studentDueSummary($c)['total_due']);
        $feesDueLabel = $children->isEmpty()
            ? '—'
            : '৳'.number_format($totalFeesDue, 0);

        return [
            'role' => 'parent',
            'title' => 'Your children',
            'subtitle' => 'Track attendance, results, and fee status for your children.',
            'stats' => [
                ['label' => 'Children', 'value' => $children->count(), 'icon' => 'users', 'tone' => 'accent'],
                ['label' => 'Attendance (avg)', 'value' => $attendanceAvg, 'icon' => 'check', 'tone' => 'success'],
                ['label' => 'Fees due', 'value' => $feesDueLabel, 'icon' => 'wallet', 'tone' => 'warning', 'href' => '/parent/fees'],
                ['label' => 'Published notices', 'value' => Post::query()->ofType(PostType::NOTICE)->published()->count(), 'icon' => 'bell', 'href' => '/notices'],
            ],
            'cards' => [
                [
                    'title' => 'Your children',
                    'items' => $children->isEmpty()
                        ? [['label' => 'No children linked to this account yet', 'value' => '—']]
                        : $children->map(fn (Student $c) => [
                            'label' => $c->name_en,
                            'value' => $c->class
                                ? trim($c->class->class_level.' '.$c->class->section_name)
                                : '—',
                        ])->all(),
                ],
                [
                    'title' => 'Latest results',
                    'items' => $resultItems->isEmpty()
                        ? [['label' => 'No results available yet', 'value' => '—']]
                        : $resultItems->all(),
                ],
            ],
            'sidebar' => $this->roleSidebar('parent'),
            'notificationCount' => 0,
            'attendanceSummary' => $this->getAttendanceSummary(),
            'upcomingExams' => $this->getUpcomingExams(),
            'recentNotices' => $this->getRecentNotices(),
            'schoolInfo' => $this->getSchoolInfo(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAttendanceSummary(): array
    {
        $todayAttendance = AttendanceRecord::query()
            ->whereDate('date', today())
            ->get(['status']);

        $totalStudents = Student::query()->count();
        $markedToday = $todayAttendance->count();
        $present = $todayAttendance->where('status', 'present')->count();
        $absent = $todayAttendance->where('status', 'absent')->count();
        $late = $todayAttendance->where('status', 'late')->count();
        $rate = $markedToday > 0 ? round(($present / $markedToday) * 100, 1) : 0;

        return [
            'marked_today' => $markedToday,
            'total_students' => $totalStudents,
            'present' => $present,
            'absent' => $absent,
            'late' => $late,
            'rate' => $rate,
            'date_formatted' => now()->format('D, M d, Y'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function getFinanceSummary(): array
    {
        $totalInvoiced = (float) FeeInvoice::query()->sum('amount');
        $totalDiscount = (float) FeeInvoice::query()->sum('discount_amount');
        $totalCollected = (float) FeeInvoice::query()->sum('paid_amount');
        $totalDue = max(0, $totalInvoiced - $totalDiscount - $totalCollected);
        $netInvoiced = max(0, $totalInvoiced - $totalDiscount);
        $rate = $netInvoiced > 0 ? round(($totalCollected / $netInvoiced) * 100, 1) : 0;

        return [
            'total_invoiced' => $totalInvoiced,
            'total_collected' => $totalCollected,
            'total_due' => $totalDue,
            'collection_rate' => $rate,
            'currency' => '৳',
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function getUpcomingExams(): array
    {
        return Exam::query()
            ->with('session')
            ->orderBy('start_date', 'desc')
            ->take(4)
            ->get()
            ->map(function (Exam $exam) {
                $today = today();
                $status = 'Upcoming';
                if ($exam->start_date && $exam->end_date) {
                    if ($today->between($exam->start_date, $exam->end_date)) {
                        $status = 'Ongoing';
                    } elseif ($today->gt($exam->end_date)) {
                        $status = 'Completed';
                    }
                }

                return [
                    'id' => $exam->id,
                    'name' => $exam->name_en,
                    'session' => $exam->session?->session_name ?? '—',
                    'start_date' => $exam->start_date?->format('M d, Y'),
                    'end_date' => $exam->end_date?->format('M d, Y'),
                    'is_published' => (bool) $exam->is_published,
                    'status' => $status,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function getRecentNotices(): array
    {
        return Post::query()
            ->ofType(PostType::NOTICE)
            ->published()
            ->latest('published_at')
            ->take(4)
            ->get(['id', 'title_en', 'published_at', 'slug'])
            ->map(fn (Post $p) => [
                'id' => $p->id,
                'title' => $p->title_en,
                'slug' => $p->slug,
                'time' => $p->published_at?->diffForHumans() ?? 'Recently',
                'date' => $p->published_at?->format('M d, Y') ?? '—',
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    protected function getZktecoSummary(): array
    {
        $devices = ZktecoDevice::query()
            ->select(['id', 'name', 'ip_address', 'port', 'is_enabled', 'last_sync_at', 'last_sync_status'])
            ->take(5)
            ->get()
            ->map(fn (ZktecoDevice $d) => [
                'id' => $d->id,
                'device_name' => $d->name,
                'ip_address' => $d->ip_address,
                'port' => $d->port,
                'status' => $d->is_enabled ? 'online' : 'disabled',
                'is_enabled' => (bool) $d->is_enabled,
                'last_sync_at' => $d->last_sync_at?->diffForHumans() ?? 'Never',
            ])
            ->values()
            ->all();

        $total = ZktecoDevice::count();
        $online = ZktecoDevice::where('is_enabled', true)->count();

        return [
            'total' => $total,
            'online' => $online,
            'offline' => max(0, $total - $online),
            'devices' => $devices,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function getCommunicationSummary(): array
    {
        $smsSent = CommunicationLog::query()->where('channel', 'sms')->count();
        $emailSent = CommunicationLog::query()->where('channel', 'email')->count();

        return [
            'sms_sent' => $smsSent,
            'email_sent' => $emailSent,
            'total' => $smsSent + $emailSent,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function getSchoolInfo(): array
    {
        $institution = null;
        try {
            $institution = Institution::query()->orderBy('id')->first();
        } catch (\Throwable) {
        }

        $activeSession = AcademicSession::where('is_active', true)->first();

        return [
            'name' => $institution?->name_en ?? 'School Management System',
            'name_bn' => $institution?->name_bn ?? '',
            'eiin' => $institution?->eiin_number ?? '',
            'session' => $activeSession?->session_name ?? (string) date('Y'),
            'logo_url' => $institution?->logoUrl(),
        ];
    }

    /**
     * Every role sees the full menu; unauthorized pages show a
     * "not authorized" modal instead of hiding the links (owner request).
     *
     * @return array<int, array<string, mixed>>
     */
    public function fullSidebar(string $role): array
    {
        $groups = [
            [
                'title' => __('ui.sidebar.overview'),
                'items' => [
                    ['label' => __('ui.sidebar.dashboard'), 'href' => "/{$role}/dashboard", 'match' => "{$role}/dashboard", 'icon' => 'home'],
                ],
            ],
        ];

        if ($role === 'teacher') {
            $groups[] = [
                'title' => __('ui.sidebar.teacher_desk'),
                'items' => [
                    ['label' => __('ui.sidebar.take_attendance'), 'href' => '/teacher/attendance', 'match' => 'teacher/attendance', 'icon' => 'check'],
                    ['label' => __('ui.sidebar.exam_marks'), 'href' => '/teacher/exams', 'match' => 'teacher/exams', 'icon' => 'sparkles'],
                    ['label' => __('ui.sidebar.question_papers'), 'href' => '/teacher/questions', 'match' => 'teacher/questions', 'icon' => 'pencil'],
                    ['label' => __('ui.sidebar.my_routine'), 'href' => '/teacher/routine', 'match' => 'teacher/routine', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.homework'), 'href' => '/teacher/homework', 'match' => 'teacher/homework', 'icon' => 'book-open'],
                    ['label' => __('ui.sidebar.leave_requests'), 'href' => '/teacher/leaves', 'match' => 'teacher/leaves', 'icon' => 'list'],
                ],
            ];
        }

        if ($role === 'student') {
            $groups[] = [
                'title' => __('ui.sidebar.my_academics'),
                'items' => [
                    ['label' => __('ui.sidebar.my_results'), 'href' => '/student/results', 'match' => 'student/results', 'icon' => 'sparkles'],
                    ['label' => __('ui.sidebar.admit_cards'), 'href' => '/student/admit-cards', 'match' => 'student/admit-cards', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.fees'), 'href' => '/student/fees', 'match' => 'student/fees', 'icon' => 'wallet'],
                    ['label' => __('ui.sidebar.class_routine'), 'href' => '/student/routine', 'match' => 'student/routine', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.homework'), 'href' => '/student/homework', 'match' => 'student/homework', 'icon' => 'book-open'],
                    ['label' => __('ui.sidebar.leave_requests'), 'href' => '/student/leaves', 'match' => 'student/leaves', 'icon' => 'list'],
                ],
            ];
        }

        if ($role === 'parent') {
            $groups[] = [
                'title' => __('ui.sidebar.children'),
                'items' => [
                    ['label' => __('ui.sidebar.results'), 'href' => '/parent/results', 'match' => ['parent/results', 'parent/children/*/results'], 'icon' => 'sparkles'],
                    ['label' => __('ui.sidebar.admit_cards'), 'href' => '/parent/admit-cards', 'match' => ['parent/admit-cards', 'parent/children/*/admit-cards'], 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.fees'), 'href' => '/parent/fees', 'match' => ['parent/fees', 'parent/children/*/fees'], 'icon' => 'wallet'],
                    ['label' => __('ui.sidebar.class_routine'), 'href' => '/parent/routine', 'match' => 'parent/routine', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.homework'), 'href' => '/parent/homework', 'match' => 'parent/homework', 'icon' => 'book-open'],
                    ['label' => __('ui.sidebar.leave_requests'), 'href' => '/parent/leaves', 'match' => 'parent/leaves', 'icon' => 'list'],
                ],
            ];
        }

        $unreadBadge = 0;
        try {
            if ($authUser = request()?->user()) {
                $unreadBadge = UserNotification::query()->forUser($authUser)->whereNull('read_at')->count();
            }
        } catch (\Throwable) {
        }

        // Composing/managing notices is restricted to admins, so only admins
        // get the shortcut in the sidebar.
        $communicationItems = [
            ['label' => __('ui.sidebar.sms_email'), 'href' => '/admin/communication/messages', 'match' => 'admin/communication/messages', 'icon' => 'mail'],
            ['label' => __('ui.sidebar.notice_board'), 'href' => '/notices', 'match' => 'notices', 'icon' => 'megaphone'],
        ];

        if ($role === 'admin') {
            $communicationItems[] = ['label' => __('ui.sidebar.manage_notices'), 'href' => '/admin/posts/notice', 'match' => 'admin/posts/notice', 'icon' => 'pencil'];
        }

        return [
            ...$groups,
            [
                'title' => __('ui.sidebar.school'),
                'items' => [
                    ['label' => __('ui.sidebar.academic_sessions'), 'href' => '/admin/academic-sessions', 'match' => 'admin/academic-sessions', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.classes_sections'), 'href' => '/admin/classes-and-sections', 'match' => 'admin/classes-and-sections', 'icon' => 'grid'],
                    ['label' => __('ui.sidebar.class_routine'), 'href' => '/admin/routines', 'match' => 'admin/routines', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.holidays'), 'href' => '/admin/holidays', 'match' => 'admin/holidays', 'icon' => 'calendar'],
                ],
            ],
            [
                'title' => __('ui.sidebar.people'),
                'items' => [
                    ['label' => __('ui.sidebar.admissions'), 'href' => '/admin/admissions', 'match' => 'admin/admissions', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.students'), 'href' => '/admin/students', 'match' => 'admin/students', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.teachers'), 'href' => '/admin/teachers', 'match' => 'admin/teachers', 'icon' => 'briefcase'],
                    ['label' => __('ui.sidebar.leave_requests'), 'href' => '/admin/leaves', 'match' => 'admin/leaves', 'icon' => 'list'],
                    ['label' => __('ui.sidebar.users'), 'href' => '/admin/users', 'match' => 'admin/users', 'icon' => 'users'],
                ],
            ],
            [
                'title' => __('ui.sidebar.academic'),
                'items' => [
                    ['label' => __('ui.sidebar.subjects'), 'href' => '/admin/subjects', 'match' => 'admin/subjects', 'icon' => 'book-open'],
                    ['label' => __('ui.sidebar.syllabus'), 'href' => '/admin/syllabus', 'match' => 'admin/syllabus', 'icon' => 'list'],
                    ['label' => __('ui.sidebar.homework'), 'href' => '/admin/homework', 'match' => 'admin/homework', 'icon' => 'book-open'],
                    ['label' => __('ui.sidebar.exams'), 'href' => '/admin/exams', 'match' => 'admin/exams', 'icon' => 'sparkles'],
                    ['label' => __('ui.sidebar.exam_schedules'), 'href' => '/admin/exams/schedules', 'match' => 'admin/exams/schedules', 'icon' => 'calendar'],
                    ['label' => __('ui.sidebar.admit_cards'), 'href' => '/admin/admit-cards', 'match' => 'admin/admit-cards', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.question_papers'), 'href' => '/admin/question-papers', 'match' => 'admin/question-papers', 'icon' => 'pencil'],
                    ['label' => __('ui.sidebar.results'), 'href' => '/admin/results', 'match' => 'admin/results', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.certificates'), 'href' => '/admin/certificates', 'match' => 'admin/certificates', 'icon' => 'graduation-cap'],
                    ['label' => __('ui.sidebar.document_templates'), 'href' => '/admin/templates', 'match' => 'admin/templates', 'icon' => 'layers'],
                    ['label' => __('ui.sidebar.fee_structures'), 'href' => '/admin/fees/structures', 'match' => 'admin/fees/structures', 'icon' => 'wallet'],
                    ['label' => __('ui.sidebar.fee_invoices'), 'href' => '/admin/fees/invoices', 'match' => ['admin/fees/invoices', 'admin/fees/payments/*'], 'icon' => 'list'],
                    ['label' => __('ui.sidebar.attendance'), 'href' => '/admin/attendance', 'match' => 'admin/attendance', 'icon' => 'check'],
                    ['label' => __('ui.sidebar.zkteco'), 'href' => '/admin/settings/zkteco', 'match' => 'admin/settings/zkteco', 'icon' => 'server'],
                ],
            ],
            [
                'title' => __('ui.sidebar.communication'),
                'items' => $communicationItems,
            ],
            [
                'title' => __('ui.sidebar.system'),
                'items' => [
                    ['label' => __('ui.sidebar.activity_log'), 'href' => '/admin/activity', 'match' => 'admin/activity', 'icon' => 'activity'],
                    ['label' => __('ui.sidebar.notifications'), 'href' => '/notifications', 'match' => 'notifications', 'icon' => 'bell', 'badge' => $unreadBadge > 0 ? $unreadBadge : null],
                    ['label' => __('ui.sidebar.settings'), 'href' => '/admin/settings', 'match' => 'admin/settings', 'icon' => 'settings'],
                ],
            ],
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function adminSidebar(): array
    {
        return $this->fullSidebar('admin');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function roleSidebar(string $role): array
    {
        return $this->fullSidebar($role);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function studentSidebar(): array
    {
        return $this->fullSidebar('student');
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function parentSidebar(): array
    {
        return $this->fullSidebar('parent');
    }
}
