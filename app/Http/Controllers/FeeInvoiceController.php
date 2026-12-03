<?php

namespace App\Http\Controllers;

use App\Enums\FeeType;
use App\Enums\InvoiceStatus;
use App\Models\ActivityLog;
use App\Models\ClassesAndSection;
use App\Models\FeeInvoice;
use App\Models\FeePayment;
use App\Models\FeeReceiptTemplate;
use App\Models\Institution;
use App\Models\Student;
use App\Models\User;
use App\Services\FeeService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FeeInvoiceController extends Controller
{
    public function __construct(private readonly FeeService $fees) {}

    public function index(Request $request): Response
    {
        $this->fees->syncOverdueStatuses();

        $status = $request->string('status')->toString() ?: null;
        $institution = Institution::current();
        $institutionId = $institution->id;
        $defaultReceiptTemplate = FeeReceiptTemplate::ensureDefault($institutionId);
        $receiptTemplates = FeeReceiptTemplate::query()
            ->where('institution_id', $institutionId)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get();
        $activeReceiptTemplateId = $request->integer('template_id') ?: $defaultReceiptTemplate->id;

        $invoices = FeeInvoice::query()
            ->with(['student:id,name_en,roll_number,class_id', 'student.class:id,class_level,section_name'])
            ->when($status, fn ($q) => $q->where('status', $status))
            ->where('institution_id', $institutionId)
            ->orderByDesc('due_date')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (FeeInvoice $i) => [
                'id' => $i->id,
                'invoice_number' => $i->invoice_number,
                'title_en' => $i->title_en,
                'fee_type' => $i->fee_type->value,
                'amount' => (float) $i->amount,
                'discount_amount' => (float) ($i->discount_amount ?? 0),
                'waiver_reason' => $i->waiver_reason,
                'paid_amount' => (float) $i->paid_amount,
                'balance' => $i->balance(),
                'due_date' => $i->due_date?->toDateString(),
                'billing_period' => $i->billing_period,
                'status' => $i->status->value,
                'status_label' => $i->status->label(),
                'student_id' => $i->student_id,
                'student_name' => $i->student?->name_en,
                'roll_number' => $i->student?->roll_number,
                'class_label' => $i->student?->class
                    ? trim($i->student->class->class_level.' '.$i->student->class->section_name)
                    : null,
            ]);

        $fromInput = $request->input('from');
        $toInput = $request->input('to');

        try {
            $fromDate = filled($fromInput) ? Carbon::parse((string) $fromInput)->startOfDay() : now()->startOfMonth();
        } catch (\Throwable) {
            $fromDate = now()->startOfMonth();
        }

        try {
            $toDate = filled($toInput) ? Carbon::parse((string) $toInput)->endOfDay() : now()->endOfDay();
        } catch (\Throwable) {
            $toDate = now()->endOfDay();
        }

        $from = $fromDate->toDateString();
        $to = $toDate->toDateString();

        $classes = ClassesAndSection::query()
            ->where('institution_id', $institutionId)
            ->orderBy('class_level')
            ->orderBy('section_name')
            ->get(['id', 'class_level', 'section_name'])
            ->map(fn (ClassesAndSection $c) => [
                'id' => $c->id,
                'label' => trim("{$c->class_level} - {$c->section_name}"),
            ]);

        $students = Student::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->with('class:id,class_level,section_name')
            ->orderBy('roll_number')
            ->limit(250)
            ->get(['id', 'name_en', 'roll_number', 'class_id'])
            ->map(fn (Student $s) => [
                'id' => $s->id,
                'label' => "{$s->name_en} (Roll {$s->roll_number}".($s->class ? " - {$s->class->class_level}" : '').')',
            ]);

        $recentPayments = FeePayment::query()
            ->where('institution_id', $institutionId)
            ->with(['student.class:id,class_level,section_name', 'student.academicSession:id,session_name', 'invoice', 'recordedBy:id,name'])
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->limit(25)
            ->get()
            ->map(function (FeePayment $p) {
                $payload = $this->formatReceiptPayload($p);

                return [
                    ...$payload,
                    'student_name' => $p->student?->name_en,
                    'roll_number' => $p->student?->roll_number,
                    'invoice_number' => $p->invoice?->invoice_number,
                ];
            });

        $userRole = $request->user()?->role?->value ?? 'admin';

        return Inertia::render('Admin/Fees/Invoices/Index', [
            'school' => $institution->toPublicArray(),
            'receiptTemplates' => $receiptTemplates,
            'activeReceiptTemplateId' => $activeReceiptTemplateId,
            'invoices' => $invoices,
            'filters' => [
                'status' => $status,
                'from' => $from,
                'to' => $to,
            ],
            'statuses' => collect(InvoiceStatus::cases())
                ->map(fn (InvoiceStatus $s) => ['value' => $s->value, 'label' => $s->label()])
                ->all(),
            'feeTypes' => collect(FeeType::cases())
                ->map(fn (FeeType $t) => ['value' => $t->value, 'label' => $t->label()])
                ->all(),
            'classes' => $classes,
            'students' => $students,
            'recentPayments' => $recentPayments,
            'defaulters' => $this->fees->defaulters($institutionId)->take(50)->all(),
            'collectionReport' => $this->fees->collectionReport(
                $fromDate,
                $toDate,
                $institutionId,
            ),
            'sidebar' => app(DashboardController::class)->fullSidebar($userRole),
        ]);
    }

    public function generate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'billing_period' => ['required', 'date_format:Y-m'],
        ]);

        $result = $this->fees->generateMonthlyInvoices(
            $validated['billing_period'],
            Institution::current()->id,
            $request->user(),
        );

        ActivityLog::record($request->user(), 'generated monthly invoices', "{$validated['billing_period']} ({$result['created']} created)");

        return redirect()->back()->with(
            'flash.message',
            "Generated {$result['created']} invoice(s). Skipped {$result['skipped']} duplicate(s)."
        );
    }

    public function storeManual(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;

        $validated = $request->validate([
            'fee_type' => ['required', Rule::enum(FeeType::class)],
            'title_en' => ['required', 'string', 'max:200'],
            'title_bn' => ['nullable', 'string', 'max:200'],
            'amount' => ['required', 'numeric', 'min:1'],
            'due_date' => ['required', 'date'],
            'target_scope' => ['required', 'in:student,class'],
            'student_id' => ['required_if:target_scope,student', 'nullable', 'exists:students,id'],
            'class_id' => ['required_if:target_scope,class', 'nullable', 'exists:classes_and_sections,id'],
            'billing_period' => ['nullable', 'string', 'max:20'],
        ]);

        $result = $this->fees->createManualInvoices(
            $institutionId,
            FeeType::from($validated['fee_type']),
            $validated['title_en'],
            $validated['title_bn'] ?? null,
            (float) $validated['amount'],
            Carbon::parse($validated['due_date']),
            $validated['target_scope'] === 'student' ? (int) $validated['student_id'] : null,
            $validated['target_scope'] === 'class' ? (int) $validated['class_id'] : null,
            $validated['billing_period'] ?? null,
            $request->user(),
        );

        ActivityLog::record($request->user(), 'issued fee invoices', "{$validated['title_en']} ({$result['created']} student(s))");

        return back()->with('flash.message', "Created {$result['created']} invoice(s) successfully.");
    }

    public function applyWaiver(Request $request, FeeInvoice $invoice): RedirectResponse
    {
        abort_unless($invoice->institution_id === Institution::current()->id, 403);

        $validated = $request->validate([
            'discount_amount' => ['required', 'numeric', 'min:0'],
            'waiver_reason' => ['nullable', 'string', 'max:255'],
            'waive_full' => ['boolean'],
        ]);

        $this->fees->applyDiscountOrWaiver(
            $invoice,
            (float) $validated['discount_amount'],
            $validated['waiver_reason'] ?? null,
            $request->boolean('waive_full')
        );

        ActivityLog::record($request->user(), 'updated fee waiver/discount', $invoice->invoice_number, FeeInvoice::class, $invoice->id);

        return back()->with('flash.message', "Discount/waiver updated for {$invoice->invoice_number}.");
    }

    public function receipt(Request $request, FeePayment $payment): Response
    {
        $user = $request->user();
        $institution = Institution::current();
        abort_unless($payment->institution_id === $institution->id, 403);

        if ($user->role === \App\Enums\UserRole::PARENT) {
            abort_unless($user->children()->whereKey($payment->student_id)->exists(), 403);
        } elseif ($user->role === \App\Enums\UserRole::STUDENT) {
            $studentId = Student::query()->where('user_id', $user->id)->value('id');
            abort_unless($studentId === $payment->student_id, 403);
        }

        $payment->load(['student.class', 'student.academicSession', 'invoice', 'recordedBy:id,name']);

        $defaultTemplate = FeeReceiptTemplate::ensureDefault($institution->id);
        $templateId = $request->integer('template_id') ?: $defaultTemplate->id;
        $template = FeeReceiptTemplate::query()
            ->where('institution_id', $institution->id)
            ->find($templateId) ?? $defaultTemplate;

        return Inertia::render('Fees/ReceiptPrint', [
            'school' => $institution->toPublicArray(),
            'template' => $template,
            'payment' => $this->formatReceiptPayload($payment),
            'backUrl' => match ($user->role) {
                \App\Enums\UserRole::PARENT => "/parent/children/{$payment->student_id}/fees",
                \App\Enums\UserRole::STUDENT => '/student/fees',
                default => '/admin/fees/invoices',
            },
        ]);
    }

    public function storeReceiptTemplate(Request $request): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        $validated = $this->validateReceiptTemplate($request);

        if ($validated['is_default']) {
            FeeReceiptTemplate::query()->where('institution_id', $institutionId)->update(['is_default' => false]);
        }

        $template = new FeeReceiptTemplate;
        $template->forceFill([
            ...$validated,
            'institution_id' => $institutionId,
        ])->save();

        ActivityLog::record($request->user(), 'created fee receipt template', $template->name, FeeReceiptTemplate::class, $template->id);

        return back()->with('flash.message', 'Fee receipt template created successfully.');
    }

    public function updateReceiptTemplate(Request $request, FeeReceiptTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        $validated = $this->validateReceiptTemplate($request);

        if ($validated['is_default']) {
            FeeReceiptTemplate::query()
                ->where('institution_id', $institutionId)
                ->where('id', '!=', $template->id)
                ->update(['is_default' => false]);
        }

        $template->forceFill($validated)->save();

        ActivityLog::record($request->user(), 'updated fee receipt template', $template->name, FeeReceiptTemplate::class, $template->id);

        return back()->with('flash.message', 'Fee receipt template updated successfully.');
    }

    public function destroyReceiptTemplate(Request $request, FeeReceiptTemplate $template): RedirectResponse
    {
        $institutionId = Institution::current()->id;
        abort_unless($template->institution_id === $institutionId, 403);

        if (FeeReceiptTemplate::query()->where('institution_id', $institutionId)->count() <= 1) {
            return back()->withErrors(['template' => 'At least one fee receipt template must remain active.']);
        }

        $wasDefault = $template->is_default;
        $name = $template->name;
        $template->delete();

        if ($wasDefault) {
            $first = FeeReceiptTemplate::query()->where('institution_id', $institutionId)->first();
            if ($first) {
                $first->forceFill(['is_default' => true])->save();
            }
        }

        ActivityLog::record($request->user(), 'deleted fee receipt template', $name);

        return back()->with('flash.message', 'Fee receipt template deleted.');
    }

    /**
     * Format full money receipt payload for both live preview and A4 printout.
     *
     * @return array<string, mixed>
     */
    protected function formatReceiptPayload(FeePayment $payment): array
    {
        return [
            'id' => $payment->id,
            'receipt_number' => $payment->receipt_number ?: sprintf('RCPT-%s-%05d', $payment->paid_at?->format('Y') ?? now()->format('Y'), $payment->id),
            'amount' => (float) $payment->amount,
            'payment_method' => $payment->payment_method->label(),
            'reference_number' => $payment->reference_number,
            'paid_at' => $payment->paid_at?->toDateString(),
            'remarks' => $payment->remarks,
            'recorded_by' => $payment->recordedBy?->name ?: 'Accounts Office',
            'invoice' => $payment->invoice ? [
                'invoice_number' => $payment->invoice->invoice_number,
                'title_en' => $payment->invoice->title_en,
                'amount' => (float) $payment->invoice->amount,
                'discount_amount' => (float) ($payment->invoice->discount_amount ?? 0),
                'paid_amount' => (float) $payment->invoice->paid_amount,
                'balance' => $payment->invoice->balance(),
            ] : null,
            'student' => [
                'id' => $payment->student?->id,
                'student_uid' => $payment->student?->student_uid,
                'name_en' => $payment->student?->name_en,
                'name_bn' => $payment->student?->name_bn,
                'roll_number' => $payment->student?->roll_number,
                'father_name_en' => $payment->student?->father_name_en,
                'father_name_bn' => $payment->student?->father_name_bn,
                'class_label' => $payment->student?->class
                    ? trim("{$payment->student->class->class_level} - {$payment->student->class->section_name}")
                    : null,
                'session_name' => $payment->student?->academicSession?->session_name,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function validateReceiptTemplate(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'style' => ['required', 'in:standard_dual,modern_voucher,compact_pos'],
            'header_title_en' => ['required', 'string', 'max:160'],
            'header_title_bn' => ['required', 'string', 'max:160'],
            'sub_header_en' => ['nullable', 'string', 'max:200'],
            'sub_header_bn' => ['nullable', 'string', 'max:200'],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'copy_mode' => ['required', 'in:dual,single,triple'],
            'show_logo' => ['boolean'],
            'show_watermark' => ['boolean'],
            'show_father_name' => ['boolean'],
            'show_invoice_breakdown' => ['boolean'],
            'show_balance_due' => ['boolean'],
            'show_amount_in_words' => ['boolean'],
            'show_collected_by' => ['boolean'],
            'footer_note_en' => ['nullable', 'string', 'max:1000'],
            'footer_note_bn' => ['nullable', 'string', 'max:1000'],
            'officer_title_en' => ['required', 'string', 'max:120'],
            'officer_title_bn' => ['required', 'string', 'max:120'],
            'authority_title_en' => ['required', 'string', 'max:120'],
            'authority_title_bn' => ['required', 'string', 'max:120'],
            'is_default' => ['boolean'],
        ]);

        foreach (['show_logo', 'show_watermark', 'show_father_name', 'show_invoice_breakdown', 'show_balance_due', 'show_amount_in_words', 'show_collected_by', 'is_default'] as $boolKey) {
            $validated[$boolKey] = $request->boolean($boolKey);
        }

        return $validated;
    }

    public function parentIndex(Request $request): Response
    {
        $children = $request->user()->children()->with('class:id,class_level,section_name')->get();

        return Inertia::render('Parent/Fees/Index', [
            'children' => $children->map(fn (Student $c) => [
                'id' => $c->id,
                'name_en' => $c->name_en,
                'roll_number' => $c->roll_number,
                'class_label' => $c->class
                    ? trim($c->class->class_level.' '.$c->class->section_name)
                    : null,
                'summary' => $this->fees->studentDueSummary($c),
                'href' => "/parent/children/{$c->id}/fees",
            ])->all(),
            'sidebar' => app(DashboardController::class)->parentSidebar(),
        ]);
    }

    public function studentIndex(Request $request): Response
    {
        $user = $request->user();
        $student = Student::query()->where('user_id', $user->id)->first();

        if ($student === null) {
            return Inertia::render('Parent/Fees/Child', [
                'student' => [
                    'id' => 0,
                    'name_en' => $user->name,
                    'roll_number' => null,
                ],
                'summary' => [
                    'total_due' => 0,
                    'invoice_count' => 0,
                    'overdue_count' => 0,
                ],
                'invoices' => [],
                'payments' => [],
                'backHref' => null,
                'receiptBasePath' => '/student/fees/payments',
                'sidebar' => app(DashboardController::class)->studentSidebar(),
            ]);
        }

        return Inertia::render('Parent/Fees/Child', [
            ...$this->buildStudentFeesPayload($student),
            'backHref' => null,
            'receiptBasePath' => '/student/fees/payments',
            'sidebar' => app(DashboardController::class)->studentSidebar(),
        ]);
    }

    public function parentChild(Request $request, Student $student): Response
    {
        $this->assertGuardianOf($request->user(), $student);

        return Inertia::render('Parent/Fees/Child', [
            ...$this->buildStudentFeesPayload($student),
            'backHref' => '/parent/fees',
            'receiptBasePath' => '/parent/fees/payments',
            'sidebar' => app(DashboardController::class)->parentSidebar(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function buildStudentFeesPayload(Student $student): array
    {
        $invoices = FeeInvoice::query()
            ->where('student_id', $student->id)
            ->orderByDesc('due_date')
            ->get()
            ->map(fn (FeeInvoice $i) => [
                'id' => $i->id,
                'invoice_number' => $i->invoice_number,
                'title_en' => $i->title_en,
                'amount' => (float) $i->amount,
                'paid_amount' => (float) $i->paid_amount,
                'balance' => $i->balance(),
                'due_date' => $i->due_date?->toDateString(),
                'status' => $i->status->value,
                'status_label' => $i->status->label(),
            ]);

        $payments = FeePayment::query()
            ->where('student_id', $student->id)
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(fn (FeePayment $p) => [
                'id' => $p->id,
                'receipt_number' => $p->receipt_number ?: sprintf('RCPT-%s-%05d', $p->paid_at?->format('Y') ?? now()->format('Y'), $p->id),
                'amount' => (float) $p->amount,
                'payment_method' => $p->payment_method->label(),
                'reference_number' => $p->reference_number,
                'paid_at' => $p->paid_at?->toDateString(),
            ]);

        return [
            'student' => [
                'id' => $student->id,
                'name_en' => $student->name_en,
                'name_bn' => $student->name_bn,
                'roll_number' => $student->roll_number,
            ],
            'summary' => $this->fees->studentDueSummary($student),
            'invoices' => $invoices,
            'payments' => $payments,
        ];
    }

    private function assertGuardianOf(User $user, Student $student): void
    {
        abort_unless(
            $user->children()->whereKey($student->id)->exists(),
            403,
            'This child is not linked to your account.'
        );
    }
}
