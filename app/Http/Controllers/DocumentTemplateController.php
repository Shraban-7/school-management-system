<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\AdmitCardTemplate;
use App\Models\DocumentTemplate;
use App\Models\FeeReceiptTemplate;
use App\Models\IdCardTemplate;
use App\Models\Institution;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DocumentTemplateController extends Controller
{
    public function index(Request $request): Response
    {
        $institution = Institution::current();
        DocumentTemplate::ensureDefaults($institution->id);
        AdmitCardTemplate::ensureDefault($institution->id);
        IdCardTemplate::ensureDefault($institution->id);
        FeeReceiptTemplate::ensureDefault($institution->id);

        $templatesByType = [];
        foreach (DocumentTemplate::TYPES as $type) {
            $templatesByType[$type] = DocumentTemplate::templatesFor($type, $institution->id);
        }

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Templates/Index', [
            'school' => $institution->toPublicArray(),
            'templatesByType' => $templatesByType,
            'counts' => [
                'admit_card' => AdmitCardTemplate::query()->where('institution_id', $institution->id)->count(),
                'id_card' => IdCardTemplate::query()->where('institution_id', $institution->id)->count(),
                'fee_receipt' => FeeReceiptTemplate::query()->where('institution_id', $institution->id)->count(),
            ],
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $validated = $this->validateTemplate($request);

        if ($validated['is_default']) {
            DocumentTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('document_type', $validated['document_type'])
                ->update(['is_default' => false]);
        }

        $template = new DocumentTemplate;
        $template->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
        ])->save();

        ActivityLog::record($request->user(), 'created document template', "{$template->document_type}: {$template->name}", DocumentTemplate::class, $template->id);

        return back()->with('flash.message', 'Document template created successfully.');
    }

    public function update(Request $request, DocumentTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        $validated = $this->validateTemplate($request, $template->document_type);

        if ($validated['is_default']) {
            DocumentTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('document_type', $template->document_type)
                ->where('id', '!=', $template->id)
                ->update(['is_default' => false]);
        }

        $template->forceFill($validated)->save();

        ActivityLog::record($request->user(), 'updated document template', "{$template->document_type}: {$template->name}", DocumentTemplate::class, $template->id);

        return back()->with('flash.message', 'Document template updated successfully.');
    }

    public function destroy(Request $request, DocumentTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        $count = DocumentTemplate::query()
            ->where('institution_id', $institutionId)
            ->where('document_type', $template->document_type)
            ->count();

        if ($count <= 1) {
            return back()->withErrors(['template' => 'At least one template must remain active for this document type.']);
        }

        $wasDefault = $template->is_default;
        $docType = $template->document_type;
        $name = $template->name;
        $template->delete();

        if ($wasDefault) {
            $first = DocumentTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('document_type', $docType)
                ->first();
            if ($first) {
                $first->forceFill(['is_default' => true])->save();
            }
        }

        ActivityLog::record($request->user(), 'deleted document template', "{$docType}: {$name}");

        return back()->with('flash.message', 'Document template deleted.');
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateTemplate(Request $request, ?string $lockedType = null): array
    {
        $validated = $request->validate([
            'document_type' => ['required', 'in:'.implode(',', DocumentTemplate::TYPES)],
            'name' => ['required', 'string', 'max:120'],
            'style' => ['required', 'in:classic,modern,compact'],
            'header_title_en' => ['required', 'string', 'max:160'],
            'header_title_bn' => ['nullable', 'string', 'max:160'],
            'sub_header_en' => ['nullable', 'string', 'max:200'],
            'sub_header_bn' => ['nullable', 'string', 'max:200'],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'layout_mode' => ['required', 'in:standard,compact,single,two_column'],
            'cards_per_row' => ['required', 'integer', 'in:1,2,3,4'],
            'show_logo' => ['boolean'],
            'show_watermark' => ['boolean'],
            'show_seal' => ['boolean'],
            'show_photo' => ['boolean'],
            'show_bilingual' => ['boolean'],
            'show_parents' => ['boolean'],
            'body_text_en' => ['nullable', 'string', 'max:2000'],
            'body_text_bn' => ['nullable', 'string', 'max:2000'],
            'left_signature_label' => ['required', 'string', 'max:120'],
            'middle_signature_label' => ['nullable', 'string', 'max:120'],
            'right_signature_label' => ['required', 'string', 'max:120'],
            'is_default' => ['boolean'],
        ]);

        if ($lockedType !== null) {
            $validated['document_type'] = $lockedType;
        }

        foreach (['show_logo', 'show_watermark', 'show_seal', 'show_photo', 'show_bilingual', 'show_parents', 'is_default'] as $boolKey) {
            $validated[$boolKey] = $request->boolean($boolKey);
        }

        return $validated;
    }
}
