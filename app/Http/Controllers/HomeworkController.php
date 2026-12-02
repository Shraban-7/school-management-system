<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Models\AcademicSession;
use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\HomeworkAssignment;
use App\Models\Institution;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class HomeworkController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $institutionId = Institution::current()->id;
        $role = $user->role?->value ?? 'admin';
        $classId = $request->integer('class_id') ?: null;

        $query = HomeworkAssignment::query()
            ->where('institution_id', $institutionId)
            ->with(['schoolClass:id,class_level,section_name', 'subject:id,name_en,name_bn', 'creator:id,name'])
            ->orderByDesc('due_date')
            ->orderByDesc('created_at');

        if ($role === 'student') {
            $student = Student::query()->where('user_id', $user->id)->first();
            $query->where('class_id', $student?->class_id ?? 0);
        } elseif ($role === 'parent') {
            $classIds = $user->children()->pluck('students.class_id')->filter()->unique()->values();
            if ($classId && $classIds->contains($classId)) {
                $query->where('class_id', $classId);
            } else {
                $query->whereIn('class_id', $classIds->isNotEmpty() ? $classIds : [0]);
            }
        } elseif ($classId) {
            $query->where('class_id', $classId);
        }

        $assignments = $query->paginate(15)->withQueryString()->through(fn (HomeworkAssignment $h) => [
            'id' => $h->id,
            'title_en' => $h->title_en,
            'title_bn' => $h->title_bn,
            'description' => $h->description,
            'assigned_date' => $h->assigned_date?->toDateString(),
            'due_date' => $h->due_date?->toDateString(),
            'class_id' => $h->class_id,
            'class_label' => $h->schoolClass ? trim("{$h->schoolClass->class_level} - {$h->schoolClass->section_name}") : null,
            'subject_name' => $h->subject?->name_en,
            'creator_name' => $h->creator?->name,
            'attachment_name' => $h->attachment_name,
            'has_attachment' => filled($h->attachment_path),
            'created_by' => $h->created_by,
        ]);

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institutionId)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name']);

        $subjects = Subject::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->orderBy('name_en')
            ->get(['id', 'name_en', 'class_level']);

        return Inertia::render('Homework/Index', [
            'assignments' => $assignments,
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
                'class_level' => $c->class_level,
            ]),
            'subjects' => $subjects,
            'canManage' => in_array($user->role, [UserRole::ADMIN, UserRole::HEADMASTER, UserRole::TEACHER], true),
            'role' => $role,
            'routePrefix' => in_array($user->role, [UserRole::ADMIN, UserRole::HEADMASTER], true) ? '/admin/homework' : "/{$role}/homework",
            'filters' => ['class_id' => $classId],
            'sidebar' => app(DashboardController::class)->fullSidebar($role),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(in_array($user->role, [UserRole::ADMIN, UserRole::HEADMASTER, UserRole::TEACHER], true), 403);

        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'class_id' => ['required', 'exists:classes_and_sections,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'title_en' => ['required', 'string', 'max:255'],
            'title_bn' => ['nullable', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
            'assigned_date' => ['required', 'date'],
            'due_date' => ['required', 'date', 'after_or_equal:assigned_date'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,doc,docx,png,jpg,jpeg', 'max:10240'],
        ]);

        $attachmentPath = null;
        $attachmentName = null;
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $attachmentPath = $file->store('homework', 'public');
            $attachmentName = $file->getClientOriginalName();
        }

        $hw = new HomeworkAssignment;
        $hw->forceFill([
            'institution_id' => $institutionId,
            'session_id' => AcademicSession::where('is_active', true)->value('id'),
            'class_id' => $validated['class_id'],
            'subject_id' => $validated['subject_id'],
            'teacher_id' => Teacher::query()->where('user_id', $user->id)->value('id'),
            'created_by' => $user->id,
            'title_en' => $validated['title_en'],
            'title_bn' => $validated['title_bn'] ?? null,
            'description' => $validated['description'],
            'assigned_date' => $validated['assigned_date'],
            'due_date' => $validated['due_date'],
            'attachment_path' => $attachmentPath,
            'attachment_name' => $attachmentName,
            'status' => 'published',
        ])->save();

        ActivityLog::record($user, 'assigned homework', $hw->title_en, HomeworkAssignment::class, $hw->id);

        return back()->with('flash.message', 'Homework published to class successfully.');
    }

    public function download(Request $request, HomeworkAssignment $homework): StreamedResponse
    {
        abort_unless($homework->institution_id === Institution::current()->id, 403);
        abort_unless($homework->attachment_path && Storage::disk('public')->exists($homework->attachment_path), 404);

        return Storage::disk('public')->download(
            $homework->attachment_path,
            $homework->attachment_name ?: basename($homework->attachment_path)
        );
    }

    public function destroy(Request $request, HomeworkAssignment $homework): RedirectResponse
    {
        $user = $request->user();
        $isManager = in_array($user->role, [UserRole::ADMIN, UserRole::HEADMASTER], true);
        abort_unless($isManager || $homework->created_by === $user->id, 403);

        if ($homework->attachment_path && Storage::disk('public')->exists($homework->attachment_path)) {
            Storage::disk('public')->delete($homework->attachment_path);
        }

        $homework->delete();

        return back()->with('flash.message', 'Homework removed.');
    }
}
