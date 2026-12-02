<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\DocumentTemplate;
use App\Models\IdCardTemplate;
use App\Models\Institution;
use App\Models\Student;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CertificateController extends Controller
{
    public function index(Request $request): Response
    {
        $institution = Institution::current();
        $defaultTemplate = IdCardTemplate::ensureDefault($institution->id);
        $classId = $request->integer('class_id') ?: null;
        $templateId = $request->integer('template_id') ?: $defaultTemplate->id;

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institution->id)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name']);

        $templates = IdCardTemplate::query()
            ->where('institution_id', $institution->id)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get();

        $certTemplates = DocumentTemplate::templatesFor(DocumentTemplate::TYPE_CERTIFICATE, $institution->id);
        $certTemplateId = $request->integer('cert_template_id') ?: $certTemplates->first()?->id;

        $students = Student::query()
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->when($classId, fn ($q) => $q->where('class_id', $classId))
            ->with(['class:id,class_level,section_name,version,shift', 'academicSession:id,session_name'])
            ->orderBy('roll_number')
            ->limit(120)
            ->get()
            ->map(fn (Student $s) => $this->formatIdCardStudent($s));

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Certificates/Index', [
            'school' => $institution->toPublicArray(),
            'classes' => $classes->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
            ]),
            'templates' => $templates,
            'certTemplates' => $certTemplates,
            'students' => $students,
            'filters' => [
                'class_id' => $classId,
                'template_id' => $templateId,
                'cert_template_id' => $certTemplateId,
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function printIdCards(Request $request): Response
    {
        $institution = Institution::current();
        $defaultTemplate = IdCardTemplate::ensureDefault($institution->id);
        $classId = $request->integer('class_id') ?: null;
        $studentId = $request->integer('student_id') ?: null;
        $templateId = $request->integer('template_id') ?: $defaultTemplate->id;

        $template = IdCardTemplate::query()
            ->where('institution_id', $institution->id)
            ->find($templateId) ?? $defaultTemplate;

        $students = Student::query()
            ->where('institution_id', $institution->id)
            ->where('is_active', true)
            ->when($studentId, fn ($q) => $q->whereKey($studentId))
            ->when(! $studentId && $classId, fn ($q) => $q->where('class_id', $classId))
            ->with(['class', 'academicSession'])
            ->orderBy('roll_number')
            ->get()
            ->map(fn (Student $s) => $this->formatIdCardStudent($s));

        $query = array_filter([
            'class_id' => $classId,
            'template_id' => $templateId,
        ]);

        return Inertia::render('Admin/Certificates/IdCardPrint', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'students' => $students,
            'backUrl' => '/admin/certificates'.($query ? '?'.http_build_query($query) : ''),
        ]);
    }

    public function storeIdCardTemplate(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $validated = $this->validateIdCardTemplate($request);

        if ($validated['is_default']) {
            IdCardTemplate::query()->where('institution_id', $institutionId)->update(['is_default' => false]);
        }

        $template = new IdCardTemplate;
        $template->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
        ])->save();

        ActivityLog::record($request->user(), 'created ID card template', $template->name, IdCardTemplate::class, $template->id);

        return back()->with('flash.message', 'ID card template created successfully.');
    }

    public function updateIdCardTemplate(Request $request, IdCardTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        $validated = $this->validateIdCardTemplate($request);

        if ($validated['is_default']) {
            IdCardTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('id', '!=', $template->id)
                ->update(['is_default' => false]);
        }

        $template->forceFill($validated)->save();

        ActivityLog::record($request->user(), 'updated ID card template', $template->name, IdCardTemplate::class, $template->id);

        return back()->with('flash.message', 'ID card template updated successfully.');
    }

    public function destroyIdCardTemplate(Request $request, IdCardTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        if (IdCardTemplate::query()->where('institution_id', $institutionId)->count() <= 1) {
            return back()->withErrors(['template' => 'At least one ID card template must remain active.']);
        }

        $wasDefault = $template->is_default;
        $name = $template->name;
        $template->delete();

        if ($wasDefault) {
            $first = IdCardTemplate::query()->where('institution_id', $institutionId)->first();
            if ($first) {
                $first->forceFill(['is_default' => true])->save();
            }
        }

        ActivityLog::record($request->user(), 'deleted ID card template', $name);

        return back()->with('flash.message', 'ID card template deleted.');
    }

    public function printCertificate(Request $request, Student $student): Response
    {
        $institution = Institution::current();
        abort_unless($student->institution_id === $institution->id, 403);

        $type = $request->string('type')->toString() ?: 'testimonial';
        if (! in_array($type, ['tc', 'testimonial', 'studentship'], true)) {
            $type = 'testimonial';
        }

        $student->load(['class', 'academicSession']);
        $template = DocumentTemplate::resolveForRequest(
            DocumentTemplate::TYPE_CERTIFICATE,
            $request->integer('template_id') ?: null,
            $institution->id,
        );

        return Inertia::render('Admin/Certificates/DocumentPrint', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'type' => $type,
            'serialNo' => sprintf('%s-%s-%04d', strtoupper($type), now()->format('Y'), $student->id),
            'issueDate' => now()->toDateString(),
            'remarks' => $request->string('remarks')->toString() ?: null,
            'reason' => $request->string('reason')->toString() ?: null,
            'student' => [
                'id' => $student->id,
                'student_uid' => $student->student_uid ?: sprintf('STU-%s-%04d', now()->format('Y'), $student->id),
                'name_en' => $student->name_en,
                'name_bn' => $student->name_bn,
                'father_name_en' => $student->father_name_en,
                'mother_name_en' => $student->mother_name_en,
                'date_of_birth' => $student->date_of_birth?->toDateString(),
                'roll_number' => $student->roll_number,
                'board_roll' => $student->board_roll,
                'board_registration_no' => $student->board_registration_no,
                'class_level' => $student->class?->class_level,
                'section_name' => $student->class?->section_name,
                'session_name' => $student->academicSession?->session_name,
                'permanent_address' => $student->permanent_address ?: $student->present_address,
                'photo_url' => $student->photoUrl(),
            ],
            'backUrl' => '/admin/certificates',
        ]);
    }

    /**
     * Format complete student & class fields shared by ID Card preview and bulk print.
     *
     * @return array<string, mixed>
     */
    protected function formatIdCardStudent(Student $s): array
    {
        return [
            'id' => $s->id,
            'student_uid' => $s->student_uid ?: sprintf('STU-%s-%04d', now()->format('Y'), $s->id),
            'name_en' => $s->name_en,
            'name_bn' => $s->name_bn,
            'roll_number' => $s->roll_number,
            'blood_group' => $s->blood_group,
            'date_of_birth' => $s->date_of_birth?->toDateString(),
            'gender' => $s->gender,
            'father_name_en' => $s->father_name_en,
            'father_name_bn' => $s->father_name_bn,
            'mother_name_en' => $s->mother_name_en,
            'board_roll' => $s->board_roll,
            'board_registration_no' => $s->board_registration_no,
            'guardian_phone' => $s->guardian_phone ?: $s->father_phone ?: $s->mother_phone,
            'permanent_address' => $s->present_address ?: $s->permanent_address,
            'class_label' => $s->class ? trim("{$s->class->class_level} - {$s->class->section_name}") : '—',
            'class_level' => $s->class?->class_level,
            'section_name' => $s->class?->section_name,
            'version' => $s->class?->version,
            'shift' => $s->class?->shift ?? 'general',
            'session_name' => $s->academicSession?->session_name,
            'photo_url' => $s->photoUrl(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateIdCardTemplate(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'style' => ['required', 'in:classic_vertical,modern_lanyard,landscape_smart'],
            'orientation' => ['required', 'in:portrait,landscape'],
            'header_title_en' => ['required', 'string', 'max:160'],
            'header_title_bn' => ['required', 'string', 'max:160'],
            'sub_header_en' => ['nullable', 'string', 'max:200'],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'cards_per_row' => ['required', 'integer', 'in:2,3,4'],
            'show_photo' => ['boolean'],
            'show_blood_group' => ['boolean'],
            'show_father_name' => ['boolean'],
            'show_guardian_phone' => ['boolean'],
            'show_address' => ['boolean'],
            'show_dob' => ['boolean'],
            'show_watermark' => ['boolean'],
            'show_qr_code' => ['boolean'],
            'valid_until_label' => ['nullable', 'string', 'max:120'],
            'authority_label_en' => ['required', 'string', 'max:120'],
            'authority_label_bn' => ['required', 'string', 'max:120'],
            'back_notice_en' => ['nullable', 'string', 'max:500'],
            'is_default' => ['boolean'],
        ]);

        foreach (['show_photo', 'show_blood_group', 'show_father_name', 'show_guardian_phone', 'show_address', 'show_dob', 'show_watermark', 'show_qr_code', 'is_default'] as $boolKey) {
            $validated[$boolKey] = $request->boolean($boolKey);
        }

        return $validated;
    }
}
