<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\AttendanceRecord;
use App\Models\Institution;
use App\Models\LeaveRequest;
use App\Models\SchoolHoliday;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\UserNotification;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LeaveRequestController extends Controller
{
    public function adminIndex(Request $request): Response
    {
        $institutionId = Institution::current()->id;
        $status = $request->string('status')->toString() ?: null;

        $leaves = LeaveRequest::query()
            ->where('institution_id', $institutionId)
            ->when($status, fn ($q) => $q->where('status', $status))
            ->with(['user:id,name,role', 'student.class', 'teacher:id,name_en,designation', 'reviewer:id,name'])
            ->orderByRaw("CASE status WHEN 'pending' THEN 1 WHEN 'approved' THEN 2 ELSE 3 END")
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (LeaveRequest $l) => $this->serializeLeave($l));

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Leaves/Index', [
            'leaves' => $leaves,
            'filters' => ['status' => $status],
            'stats' => [
                'pending' => LeaveRequest::query()->where('institution_id', $institutionId)->where('status', 'pending')->count(),
                'approved' => LeaveRequest::query()->where('institution_id', $institutionId)->where('status', 'approved')->count(),
                'rejected' => LeaveRequest::query()->where('institution_id', $institutionId)->where('status', 'rejected')->count(),
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function portalIndex(Request $request): Response
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;
        $role = $user->role?->value ?? 'student';

        $student = $role === 'student'
            ? Student::query()->where('user_id', $user->id)->first()
            : null;
        $children = $role === 'parent'
            ? $user->children()->with('class')->get()
            : collect();
        $teacher = $role === 'teacher'
            ? Teacher::query()->where('user_id', $user->id)->first()
            : null;

        $leaves = LeaveRequest::query()
            ->where('institution_id', $institutionId)
            ->where(function ($q) use ($user, $children): void {
                $q->where('user_id', $user->id);
                if ($children->isNotEmpty()) {
                    $q->orWhereIn('student_id', $children->pluck('id'));
                }
            })
            ->with(['student.class', 'teacher', 'reviewer:id,name'])
            ->orderByDesc('created_at')
            ->paginate(15)
            ->through(fn (LeaveRequest $l) => $this->serializeLeave($l));

        return Inertia::render('Leaves/Portal', [
            'leaves' => $leaves,
            'role' => $role,
            'studentId' => $student?->id,
            'teacherId' => $teacher?->id,
            'children' => $children->map(fn (Student $c) => [
                'id' => $c->id,
                'name_en' => $c->name_en,
                'class_label' => $c->class ? trim("{$c->class->class_level} - {$c->class->section_name}") : '',
            ]),
            'postUrl' => "/{$role}/leaves",
            'sidebar' => app(DashboardController::class)->fullSidebar($role),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'student_id' => ['nullable', 'exists:students,id'],
            'leave_type' => ['required', 'in:sick,casual,earned,emergency,other'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'reason' => ['required', 'string', 'max:2000'],
        ]);

        $studentId = null;
        $teacherId = null;
        $applicantType = 'staff';

        if ($user->role === UserRole::STUDENT) {
            $studentId = Student::query()->where('user_id', $user->id)->value('id');
            $applicantType = 'student';
        } elseif ($user->role === UserRole::PARENT) {
            $childIds = $user->children()->pluck('students.id');
            abort_unless(! empty($validated['student_id']) && $childIds->contains((int) $validated['student_id']), 403);
            $studentId = (int) $validated['student_id'];
            $applicantType = 'student';
        } elseif ($user->role === UserRole::TEACHER) {
            $teacherId = Teacher::query()->where('user_id', $user->id)->value('id');
            $applicantType = 'teacher';
        }

        $leave = new LeaveRequest;
        $leave->forceFill([
            'institution_id' => $institutionId,
            'user_id' => $user->id,
            'student_id' => $studentId,
            'teacher_id' => $teacherId,
            'applicant_type' => $applicantType,
            'leave_type' => $validated['leave_type'],
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'reason' => $validated['reason'],
            'status' => 'pending',
        ])->save();

        foreach (['admin', 'headmaster'] as $role) {
            UserNotification::notifyRole(
                $role,
                "New Leave Request ({$applicantType})",
                "{$user->name} requested leave from {$validated['start_date']} to {$validated['end_date']}.",
                'leave',
                '/admin/leaves'
            );
        }

        ActivityLog::record($user, 'submitted leave request', "{$validated['start_date']} to {$validated['end_date']}", LeaveRequest::class, $leave->id);

        return back()->with('flash.message', 'Leave application submitted successfully.');
    }

    public function review(Request $request, LeaveRequest $leaveRequest): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($leaveRequest->institution_id === $institutionId, 403);

        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'review_remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $leaveRequest->forceFill([
            'status' => $validated['status'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'review_remarks' => $validated['review_remarks'] ?? null,
        ])->save();

        // Sync approved student leave into attendance_records for working days
        if ($validated['status'] === 'approved' && $leaveRequest->student_id && $leaveRequest->student) {
            $student = $leaveRequest->student;
            $cursor = Carbon::parse($leaveRequest->start_date);
            $end = Carbon::parse($leaveRequest->end_date);

            while ($cursor->lte($end)) {
                if (! SchoolHoliday::isOffDay($cursor, $institutionId)) {
                    $record = AttendanceRecord::query()
                        ->where('student_id', $student->id)
                        ->whereDate('date', $cursor->toDateString())
                        ->first() ?? new AttendanceRecord;

                    $record->forceFill([
                        'student_id' => $student->id,
                        'classes_and_sections_id' => $student->class_id,
                        'taken_by' => $request->user()->id,
                        'date' => $cursor->toDateString(),
                        'status' => 'leave',
                        'remarks' => "Approved {$leaveRequest->leave_type} leave (#{$leaveRequest->id})",
                    ])->save();
                }

                $cursor->addDay();
            }
        }

        if ($leaveRequest->user) {
            UserNotification::notifyUser(
                $leaveRequest->user,
                'Leave Request '.ucfirst($validated['status']),
                "Your leave request ({$leaveRequest->start_date?->toDateString()} - {$leaveRequest->end_date?->toDateString()}) was {$validated['status']}.",
                'leave'
            );
        }

        ActivityLog::record(
            $request->user(),
            "{$validated['status']} leave request",
            "Leave #{$leaveRequest->id}",
            LeaveRequest::class,
            $leaveRequest->id
        );

        return back()->with('flash.message', 'Leave request '.ucfirst($validated['status']).'.');
    }

    /**
     * @return array<string, mixed>
     */
    protected function serializeLeave(LeaveRequest $l): array
    {
        return [
            'id' => $l->id,
            'applicant_type' => $l->applicant_type,
            'applicant_name' => $l->student?->name_en ?: ($l->teacher?->name_en ?: $l->user?->name),
            'class_label' => $l->student?->class
                ? trim("{$l->student->class->class_level} - {$l->student->class->section_name}")
                : null,
            'leave_type' => $l->leave_type,
            'start_date' => $l->start_date?->toDateString(),
            'end_date' => $l->end_date?->toDateString(),
            'days' => ($l->start_date && $l->end_date) ? ($l->start_date->diffInDays($l->end_date) + 1) : 1,
            'reason' => $l->reason,
            'status' => $l->status,
            'reviewer_name' => $l->reviewer?->name,
            'review_remarks' => $l->review_remarks,
            'created_at' => $l->created_at?->toDateTimeString(),
        ];
    }
}
