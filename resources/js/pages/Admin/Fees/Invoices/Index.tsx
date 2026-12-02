import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState, FormEvent } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import {
    FeeReceiptSheet,
    type FeeReceiptPaymentData,
    type FeeReceiptSchoolInfo,
    type FeeReceiptTemplateConfig,
} from '@/components/FeeReceiptSheet';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

export interface FeeReceiptTemplate extends FeeReceiptTemplateConfig {
    id: number;
    name: string;
    is_default: boolean;
}

interface InvoiceRow {
    id: number;
    invoice_number: string;
    title_en: string;
    fee_type: string;
    amount: number;
    discount_amount?: number;
    waiver_reason?: string | null;
    paid_amount: number;
    balance: number;
    due_date: string | null;
    status: string;
    status_label: string;
    student_name: string | null;
    student_id: number;
    roll_number: string | null;
    class_label: string | null;
}

interface RecentPaymentRow extends FeeReceiptPaymentData {
    student_name: string | null;
    roll_number: string | null;
    invoice_number: string | null;
}

interface Props {
    school?: FeeReceiptSchoolInfo;
    receiptTemplates?: FeeReceiptTemplate[];
    activeReceiptTemplateId?: number | null;
    invoices: {
        data: InvoiceRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    filters: { status: string | null; from: string; to: string };
    statuses: { value: string; label: string }[];
    feeTypes?: { value: string; label: string }[];
    classes?: { id: number; label: string }[];
    students?: { id: number; label: string }[];
    recentPayments?: RecentPaymentRow[];
    defaulters: Array<{
        student_id: number;
        name_en: string;
        roll_number: string | null;
        class_label: string | null;
        overdue_amount: number;
        overdue_invoices: number;
    }>;
    collectionReport: {
        total_collected: number;
        payment_count: number;
        by_method: Record<string, number>;
    };
    sidebar: SidebarConfig;
}

export default function Index({
    school,
    receiptTemplates = [],
    activeReceiptTemplateId = null,
    invoices,
    feeTypes = [],
    classes = [],
    students = [],
    recentPayments = [],
    defaulters,
    collectionReport,
    sidebar,
}: Props) {
    const { t, isBangla, formatNumber } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage<{ flash?: { message?: string }; school?: FeeReceiptSchoolInfo }>().props;
    const flash = pageProps.flash;
    const effectiveSchool: FeeReceiptSchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [receiptTemplateId, setReceiptTemplateId] = useState(
        activeReceiptTemplateId
            ? String(activeReceiptTemplateId)
            : receiptTemplates[0]?.id
              ? String(receiptTemplates[0].id)
              : '',
    );

    useEffect(() => {
        if (receiptTemplates.length > 0 && !receiptTemplates.some((tpl) => String(tpl.id) === String(receiptTemplateId))) {
            setReceiptTemplateId(String(receiptTemplates[0].id));
        }
    }, [receiptTemplates, receiptTemplateId]);

    const activeReceiptTemplate: FeeReceiptTemplate | undefined =
        receiptTemplates.find((tpl) => String(tpl.id) === String(receiptTemplateId)) ?? receiptTemplates[0];
    const effectiveReceiptTemplate: FeeReceiptTemplateConfig = activeReceiptTemplate ?? {
        name: 'Bangladesh Dual-Copy Money Receipt',
        style: 'standard_dual',
        header_title_en: 'MONEY RECEIPT',
        header_title_bn: 'টাকা প্রাপ্তির রসিদ',
        sub_header_en: 'Accounts & Finance Office',
        sub_header_bn: 'হিসাব ও অর্থ শাখা',
        accent_color: '#0f766e',
        copy_mode: 'dual',
        show_logo: true,
        show_watermark: true,
        show_father_name: true,
        show_invoice_breakdown: true,
        show_balance_due: true,
        show_amount_in_words: true,
        show_collected_by: true,
        footer_note_en: 'Fees once paid are non-refundable.',
        footer_note_bn: 'একবার পরিশোধিত ফি ফেরতযোগ্য নয়।',
        officer_title_en: 'Accounts Officer',
        officer_title_bn: 'হিসাবরক্ষক',
        authority_title_en: 'Headmaster / Principal',
        authority_title_bn: 'প্রধান শিক্ষক / অধ্যক্ষ',
    };

    const [showReceiptPreview, setShowReceiptPreview] = useState(true);
    const [previewPaymentId, setPreviewPaymentId] = useState(recentPayments[0]?.id ? String(recentPayments[0].id) : '');
    const [previewReceiptPayment, setPreviewReceiptPayment] = useState<RecentPaymentRow | null>(null);
    const [receiptStudioOpen, setReceiptStudioOpen] = useState(false);
    const [editingReceiptTemplate, setEditingReceiptTemplate] = useState(false);
    const [receiptStudioMobileTab, setReceiptStudioMobileTab] = useState<'edit' | 'preview'>('edit');

    useEffect(() => {
        setPreviewPaymentId((curr) => {
            if (curr && recentPayments.some((p) => String(p.id) === curr)) {
                return curr;
            }
            return recentPayments[0]?.id ? String(recentPayments[0].id) : '';
        });
    }, [recentPayments]);

    const sampleReceiptPayment: FeeReceiptPaymentData = {
        id: 0,
        receipt_number: 'RCPT-2026-00001',
        amount: 1500,
        payment_method: 'bKash',
        reference_number: 'BK9823410',
        paid_at: '2026-06-01',
        remarks: 'Monthly Tuition & Exam Fee',
        recorded_by: 'Md. Nazrul Islam (Accounts)',
        invoice: {
            invoice_number: 'INV-2026-0105',
            title_en: 'Monthly Tuition & Exam Fee',
            amount: 2000,
            discount_amount: 200,
            paid_amount: 1800,
            balance: 0,
        },
        student: {
            id: 0,
            student_uid: 'STU-2026-0001',
            name_en: 'Tahmidul Islam (Sample)',
            name_bn: 'তাহমিদুল ইসলাম',
            roll_number: '04',
            father_name_en: 'Md. Shafiqul Islam',
            class_label: 'Class 9 - A',
            session_name: '2026',
        },
    };

    const selectedPreviewPayment: FeeReceiptPaymentData =
        recentPayments.find((p) => String(p.id) === previewPaymentId) ?? recentPayments[0] ?? sampleReceiptPayment;

    const rcptForm = useForm({
        name: activeReceiptTemplate?.name ?? 'Bangladesh Dual-Copy Money Receipt',
        style: activeReceiptTemplate?.style ?? ('standard_dual' as FeeReceiptTemplateConfig['style']),
        header_title_en: activeReceiptTemplate?.header_title_en ?? 'MONEY RECEIPT',
        header_title_bn: activeReceiptTemplate?.header_title_bn ?? 'টাকা প্রাপ্তির রসিদ',
        sub_header_en: activeReceiptTemplate?.sub_header_en ?? 'Accounts & Finance Office',
        sub_header_bn: activeReceiptTemplate?.sub_header_bn ?? 'হিসাব ও অর্থ শাখা',
        accent_color: activeReceiptTemplate?.accent_color ?? '#0f766e',
        copy_mode: activeReceiptTemplate?.copy_mode ?? ('dual' as FeeReceiptTemplateConfig['copy_mode']),
        show_logo: activeReceiptTemplate?.show_logo ?? true,
        show_watermark: activeReceiptTemplate?.show_watermark ?? true,
        show_father_name: activeReceiptTemplate?.show_father_name ?? true,
        show_invoice_breakdown: activeReceiptTemplate?.show_invoice_breakdown ?? true,
        show_balance_due: activeReceiptTemplate?.show_balance_due ?? true,
        show_amount_in_words: activeReceiptTemplate?.show_amount_in_words ?? true,
        show_collected_by: activeReceiptTemplate?.show_collected_by ?? true,
        footer_note_en: activeReceiptTemplate?.footer_note_en ?? '',
        footer_note_bn: activeReceiptTemplate?.footer_note_bn ?? '',
        officer_title_en: activeReceiptTemplate?.officer_title_en ?? 'Accounts Officer',
        officer_title_bn: activeReceiptTemplate?.officer_title_bn ?? 'হিসাবরক্ষক',
        authority_title_en: activeReceiptTemplate?.authority_title_en ?? 'Headmaster / Principal',
        authority_title_bn: activeReceiptTemplate?.authority_title_bn ?? 'প্রধান শিক্ষক / অধ্যক্ষ',
        is_default: activeReceiptTemplate?.is_default ?? true,
    });

    function openReceiptStudio(createNew = false) {
        if (createNew) {
            setEditingReceiptTemplate(false);
            rcptForm.setData({
                ...rcptForm.data,
                name: 'Modern Counter Receipt Voucher',
                style: 'modern_voucher',
                accent_color: '#1e3a8a',
                copy_mode: 'dual',
                is_default: false,
            });
        } else if (activeReceiptTemplate) {
            setEditingReceiptTemplate(true);
            rcptForm.setData({
                name: activeReceiptTemplate.name,
                style: activeReceiptTemplate.style,
                header_title_en: activeReceiptTemplate.header_title_en,
                header_title_bn: activeReceiptTemplate.header_title_bn,
                sub_header_en: activeReceiptTemplate.sub_header_en ?? '',
                sub_header_bn: activeReceiptTemplate.sub_header_bn ?? '',
                accent_color: activeReceiptTemplate.accent_color,
                copy_mode: activeReceiptTemplate.copy_mode,
                show_logo: activeReceiptTemplate.show_logo,
                show_watermark: activeReceiptTemplate.show_watermark,
                show_father_name: activeReceiptTemplate.show_father_name,
                show_invoice_breakdown: activeReceiptTemplate.show_invoice_breakdown,
                show_balance_due: activeReceiptTemplate.show_balance_due,
                show_amount_in_words: activeReceiptTemplate.show_amount_in_words,
                show_collected_by: activeReceiptTemplate.show_collected_by,
                footer_note_en: activeReceiptTemplate.footer_note_en ?? '',
                footer_note_bn: activeReceiptTemplate.footer_note_bn ?? '',
                officer_title_en: activeReceiptTemplate.officer_title_en,
                officer_title_bn: activeReceiptTemplate.officer_title_bn,
                authority_title_en: activeReceiptTemplate.authority_title_en,
                authority_title_bn: activeReceiptTemplate.authority_title_bn,
                is_default: activeReceiptTemplate.is_default,
            });
        }
        setReceiptStudioOpen(true);
    }

    function saveReceiptTemplate(e: FormEvent) {
        e.preventDefault();
        if (editingReceiptTemplate && activeReceiptTemplate) {
            rcptForm.put(`/admin/fees/receipt-templates/${activeReceiptTemplate.id}`, {
                preserveScroll: true,
                onSuccess: () => setReceiptStudioOpen(false),
            });
        } else {
            rcptForm.post('/admin/fees/receipt-templates', {
                preserveScroll: true,
                onSuccess: () => setReceiptStudioOpen(false),
            });
        }
    }
    const [tab, setTab] = useState<'invoices' | 'receipts' | 'defaulters' | 'report'>('invoices');
    const [billingPeriod, setBillingPeriod] = useState(() => new Date().toISOString().slice(0, 7));

    const [showPayment, setShowPayment] = useState(false);
    const [paymentForm, setPaymentForm] = useState({
        student_id: '' as number | string,
        fee_invoice_id: '' as number | string | null,
        amount: '' as number | string,
        payment_method: 'cash',
        reference_number: '',
        paid_at: new Date().toISOString().slice(0, 10),
        remarks: '',
    });

    const [showCreateInvoice, setShowCreateInvoice] = useState(false);
    const [invoiceForm, setInvoiceForm] = useState({
        fee_type: feeTypes[0]?.value ?? 'exam_fee',
        title_en: '',
        title_bn: '',
        amount: '',
        due_date: new Date().toISOString().slice(0, 10),
        target_scope: 'class' as 'class' | 'student',
        class_id: classes[0]?.id ? String(classes[0].id) : '',
        student_id: students[0]?.id ? String(students[0].id) : '',
        billing_period: new Date().toISOString().slice(0, 7),
    });

    const [waiverInvoice, setWaiverInvoice] = useState<InvoiceRow | null>(null);
    const [waiverForm, setWaiverForm] = useState({
        discount_amount: '0',
        waiver_reason: '',
        waive_full: false,
    });

    function generateInvoices(e: FormEvent) {
        e.preventDefault();
        router.post('/admin/fees/invoices/generate', {
            billing_period: billingPeriod,
        });
    }

    function openPayment(invoice: InvoiceRow) {
        setPaymentForm({
            fee_invoice_id: invoice.id,
            student_id: invoice.student_id,
            amount: invoice.balance,
            payment_method: 'cash',
            reference_number: '',
            paid_at: new Date().toISOString().slice(0, 10),
            remarks: '',
        });
        setShowPayment(true);
    }

    function submitPayment(e: FormEvent) {
        e.preventDefault();
        router.post(
            '/admin/fees/payments',
            {
                student_id: Number(paymentForm.student_id),
                fee_invoice_id: paymentForm.fee_invoice_id ? Number(paymentForm.fee_invoice_id) : null,
                amount: Number(paymentForm.amount),
                payment_method: paymentForm.payment_method,
                reference_number: paymentForm.reference_number || null,
                paid_at: paymentForm.paid_at,
                remarks: paymentForm.remarks || null,
            },
            {
                onSuccess: () => setShowPayment(false),
            },
        );
    }

    function submitManualInvoice(e: FormEvent) {
        e.preventDefault();
        router.post(
            '/admin/fees/invoices',
            {
                ...invoiceForm,
                amount: Number(invoiceForm.amount),
                class_id: invoiceForm.target_scope === 'class' ? Number(invoiceForm.class_id) : null,
                student_id: invoiceForm.target_scope === 'student' ? Number(invoiceForm.student_id) : null,
            },
            {
                onSuccess: () => {
                    setShowCreateInvoice(false);
                    setInvoiceForm((prev) => ({ ...prev, title_en: '', title_bn: '', amount: '' }));
                },
            },
        );
    }

    function openWaiver(inv: InvoiceRow) {
        setWaiverInvoice(inv);
        setWaiverForm({
            discount_amount: String(inv.discount_amount ?? 0),
            waiver_reason: inv.waiver_reason ?? '',
            waive_full: inv.status === 'waived',
        });
    }

    function submitWaiver(e: FormEvent) {
        e.preventDefault();
        if (!waiverInvoice) return;
        router.post(
            `/admin/fees/invoices/${waiverInvoice.id}/waiver`,
            {
                discount_amount: Number(waiverForm.discount_amount || 0),
                waiver_reason: waiverForm.waiver_reason || null,
                waive_full: waiverForm.waive_full,
            },
            {
                onSuccess: () => setWaiverInvoice(null),
            },
        );
    }

    const statusClass = (status: string) =>
        status === 'paid' || status === 'waived'
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
            : status === 'overdue'
              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';

    return (
        <DashboardLayout>
            <Head title={t('fees.invoices', undefined, 'Fee Invoices')} />
            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            {t('fees.title', undefined, 'Fees')}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            {t('fees.invoices', undefined, 'Invoices & collection')}
                        </h1>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setTab('receipts');
                                openReceiptStudio(false);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-4 w-4" />
                            Receipt Templates
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowCreateInvoice(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700"
                        >
                            {isBangla ? '+ এককালীন / পরীক্ষা ফি ইনভয়েস' : '+ Issue Fee Invoice'}
                        </button>
                    </div>
                </header>

                {flash?.message && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.message}
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {[
                        ['invoices', t('fees.invoices', undefined, 'Invoices')],
                        ['receipts', isBangla ? 'টাকা প্রাপ্তির রসিদ (Receipts)' : 'Money Receipts'],
                        ['defaulters', isBangla ? 'বকেয়া তালিকা' : 'Defaulters'],
                        ['report', isBangla ? 'আদায় বিবরণী' : 'Collection report'],
                    ].map(([val, label]) => (
                        <button
                            key={val}
                            type="button"
                            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                                tab === val
                                    ? 'bg-accent-600 text-white'
                                    : 'bg-white text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                            onClick={() => setTab(val as typeof tab)}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                {tab === 'invoices' && (
                    <div className="space-y-4">
                        <form
                            className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                            onSubmit={generateInvoices}
                        >
                            <div>
                                <label className="block text-xs font-medium text-slate-500">
                                    {isBangla ? 'মাসিক বেতনের সময়কাল' : 'Billing month'}
                                </label>
                                <input
                                    value={billingPeriod}
                                    onChange={(e) => setBillingPeriod(e.target.value)}
                                    type="month"
                                    required
                                    className="mt-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <button
                                type="submit"
                                className="rounded-md bg-accent-600 px-3 py-1.5 text-sm font-semibold text-white"
                            >
                                {isBangla ? 'মাসিক ইনভয়েস তৈরি করুন' : 'Generate monthly invoices'}
                            </button>
                        </form>
                        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40 dark:text-slate-400">
                                        <tr>
                                            <th className="px-4 py-3">{t('fees.invoice_number', undefined, 'Invoice')}</th>
                                            <th className="px-4 py-3">{t('fees.student', undefined, 'Student')}</th>
                                            <th className="px-4 py-3">{t('fees.due_date', undefined, 'Due')}</th>
                                            <th className="px-4 py-3">Net / Discount</th>
                                            <th className="px-4 py-3">{isBangla ? 'বকেয়া' : 'Balance'}</th>
                                            <th className="px-4 py-3">{t('fees.status', undefined, 'Status')}</th>
                                            <th className="px-4 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {invoices.data.map((inv) => (
                                            <tr key={inv.id} className="border-t border-slate-100 dark:border-slate-800">
                                                <td className="px-4 py-3">
                                                    <div className="font-medium">{inv.invoice_number}</div>
                                                    <div className="text-xs text-slate-500">{inv.title_en}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {inv.student_name}{' '}
                                                    {inv.roll_number && (
                                                        <span className="text-xs text-slate-500">
                                                            ({isBangla ? formatNumber(inv.roll_number) : inv.roll_number})
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">{inv.due_date}</td>
                                                <td className="px-4 py-3 text-xs">
                                                    <span className="font-mono">৳{formatNumber(inv.amount.toLocaleString())}</span>
                                                    {(inv.discount_amount ?? 0) > 0 && (
                                                        <span className="ml-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">
                                                            -৳{formatNumber((inv.discount_amount ?? 0).toLocaleString())}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 font-mono font-semibold">
                                                    ৳{formatNumber(inv.balance.toLocaleString())}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(inv.status)}`}>
                                                        {inv.status_label}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                                    {inv.balance > 0 && (
                                                        <button
                                                            type="button"
                                                            className="text-xs font-semibold text-accent-600 hover:underline"
                                                            onClick={() => openPayment(inv)}
                                                        >
                                                            {isBangla ? 'টাকা গ্রহণ' : 'Pay'}
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="text-xs font-medium text-slate-600 hover:underline dark:text-slate-300"
                                                        onClick={() => openWaiver(inv)}
                                                    >
                                                        {isBangla ? 'মওকুফ / ছাড়' : 'Waiver'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination links={invoices.links} from={invoices.from} to={invoices.to} total={invoices.total} />
                        </section>
                    </div>
                )}

                {tab === 'receipts' && (
                    <div className="space-y-4">
                        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex min-w-0 flex-wrap items-center gap-3">
                                <div className="min-w-0 max-w-full">
                                    <label className="block text-[11px] font-medium text-slate-500">Active Receipt Template</label>
                                    <select
                                        value={receiptTemplateId}
                                        onChange={(e) => setReceiptTemplateId(e.target.value)}
                                        className="mt-0.5 h-9 max-w-full rounded-md border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        {receiptTemplates.map((tpl) => (
                                            <option key={tpl.id} value={tpl.id}>
                                                {tpl.name} ({tpl.copy_mode}){tpl.is_default ? ' ★ Default' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="text-xs text-slate-500 sm:pt-4">
                                    Style: <strong className="capitalize">{effectiveReceiptTemplate.style.replace('_', ' ')}</strong>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => openReceiptStudio(false)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                >
                                    <AppIcon name="settings" className="h-3.5 w-3.5" />
                                    Customize Template
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openReceiptStudio(true)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                >
                                    <AppIcon name="plus" className="h-3.5 w-3.5" />
                                    New Receipt Template
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowReceiptPreview((prev) => !prev)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                >
                                    <AppIcon name={showReceiptPreview ? 'eye-off' : 'eye'} className="h-3.5 w-3.5" />
                                    {showReceiptPreview ? 'Hide Live Preview' : 'Show Live Preview'}
                                </button>
                            </div>
                        </section>

                        {showReceiptPreview && (
                            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-800">
                                    <div>
                                        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                            Live Money Receipt Preview (রসিদ প্রিভিউ)
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            Showing Student Copy preview ({effectiveReceiptTemplate.copy_mode} copy mode on print).
                                        </p>
                                    </div>
                                    {recentPayments.length > 0 && (
                                        <select
                                            aria-label="Preview Payment Receipt"
                                            value={previewPaymentId}
                                            onChange={(e) => setPreviewPaymentId(e.target.value)}
                                            className="h-8 max-w-full rounded-md border border-slate-300 px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            {recentPayments.map((rp) => (
                                                <option key={rp.id} value={rp.id}>
                                                    {rp.receipt_number} — {rp.student_name} (৳{rp.amount.toLocaleString()})
                                                </option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                                <div className="overflow-x-auto bg-slate-100/80 p-3 sm:p-5 dark:bg-slate-950/60">
                                    <div className="mx-auto max-w-3xl">
                                        <FeeReceiptSheet
                                            school={effectiveSchool}
                                            template={effectiveReceiptTemplate}
                                            payment={selectedPreviewPayment}
                                            singleCopyOnly
                                        />
                                    </div>
                                </div>
                            </section>
                        )}

                        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                        <tr>
                                            <th className="px-4 py-3">Receipt No.</th>
                                            <th className="px-4 py-3">Student</th>
                                            <th className="px-4 py-3">Invoice</th>
                                            <th className="px-4 py-3">Method &amp; Ref</th>
                                            <th className="px-4 py-3">Amount</th>
                                            <th className="px-4 py-3">Paid On</th>
                                            <th className="px-4 py-3 text-right">Print Receipt</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentPayments.map((p) => (
                                            <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800">
                                                <td className="px-4 py-3 font-mono text-xs font-semibold">{p.receipt_number}</td>
                                                <td className="px-4 py-3">
                                                    {p.student_name} {p.roll_number ? `(#${p.roll_number})` : ''}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-slate-500">{p.invoice_number || 'General FIFO'}</td>
                                                <td className="px-4 py-3 text-xs">
                                                    {p.payment_method}
                                                    {p.reference_number ? ` (${p.reference_number})` : ''}
                                                </td>
                                                <td className="px-4 py-3 font-mono font-semibold text-emerald-700">
                                                    ৳{formatNumber(p.amount.toLocaleString())}
                                                </td>
                                                <td className="px-4 py-3 text-xs">{p.paid_at}</td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="inline-flex items-center justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewReceiptPayment(p)}
                                                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                                        >
                                                            <AppIcon name="eye" className="h-3 w-3" />
                                                            Preview
                                                        </button>
                                                        <Link
                                                            href={`/admin/fees/payments/${p.id}/receipt${receiptTemplateId ? `?template_id=${receiptTemplateId}` : ''}`}
                                                            className="inline-flex items-center rounded-md bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-700 hover:bg-accent-100"
                                                        >
                                                            Print Money Receipt (রসিদ)
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {recentPayments.length === 0 && (
                                            <tr>
                                                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                                                    No fee payments recorded yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>
                )}

                {tab === 'defaulters' && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">{t('fees.student', {}, 'Student')}</th>
                                        <th className="px-4 py-3">{t('fees.class', {}, 'Class')}</th>
                                        <th className="px-4 py-3">{t('fees.overdue', {}, 'Overdue')}</th>
                                        <th className="px-4 py-3">{t('fees.overdue_invoices', {}, 'Invoices')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {defaulters.map((d) => (
                                        <tr key={d.student_id} className="border-t border-slate-100 dark:border-slate-800">
                                            <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{d.name_en}</td>
                                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{d.class_label}</td>
                                            <td className="px-4 py-3 font-mono font-bold text-rose-600">
                                                ৳{formatNumber(d.overdue_amount.toLocaleString())}
                                            </td>
                                            <td className="px-4 py-3 font-mono">{formatNumber(d.overdue_invoices)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {tab === 'report' && (
                    <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            {t('fees.total_collected', {}, 'Total Collected')}
                        </p>
                        <p className="mt-1 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                            ৳{formatNumber(collectionReport.total_collected.toLocaleString())}
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            {t('fees.payments_in_period', { count: formatNumber(collectionReport.payment_count) }, `${formatNumber(collectionReport.payment_count)} payment(s) in selected period`)}
                        </p>
                        <ul className="mt-4 space-y-1.5 text-sm">
                            {Object.entries(collectionReport.by_method).map(([method, amt]) => (
                                <li key={method} className="flex justify-between border-b border-slate-100 py-1.5 dark:border-slate-800">
                                    <span className="text-slate-600 dark:text-slate-400">
                                        {t(`fees.methods.${method}`, {}, method)}
                                    </span>
                                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                        ৳{formatNumber(amt.toLocaleString())}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            {showPayment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
                    <form
                        className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6 dark:bg-slate-900"
                        onSubmit={submitPayment}
                    >
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            {t('fees.record_payment', {}, 'Record payment')}
                        </h2>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('fees.student_id', {}, 'Student ID')}
                            <input
                                value={paymentForm.student_id}
                                onChange={(e) => setPaymentForm({ ...paymentForm, student_id: e.target.value })}
                                type="number"
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                required
                            />
                        </label>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('fees.amount', {}, 'Amount (৳)')}
                            <input
                                value={paymentForm.amount}
                                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                                type="number"
                                step="0.01"
                                min="1"
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                required
                            />
                        </label>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('fees.payment_method', {}, 'Method')}
                            <select
                                value={paymentForm.payment_method}
                                onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            >
                                <option value="cash">Cash</option>
                                <option value="bkash">bKash</option>
                                <option value="nagad">Nagad</option>
                                <option value="rocket">Rocket</option>
                                <option value="bank">Bank transfer</option>
                            </select>
                        </label>
                        {paymentForm.payment_method !== 'cash' && (
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                {t('fees.reference_no', {}, 'Reference no.')}
                                <input
                                    value={paymentForm.reference_number}
                                    onChange={(e) => setPaymentForm({ ...paymentForm, reference_number: e.target.value })}
                                    type="text"
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                    required
                                />
                            </label>
                        )}
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                            {t('fees.paid_on', {}, 'Paid on')}
                            <input
                                value={paymentForm.paid_at}
                                onChange={(e) => setPaymentForm({ ...paymentForm, paid_at: e.target.value })}
                                type="date"
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                required
                            />
                        </label>
                        <div className="flex justify-end gap-2 pt-3">
                            <button
                                type="button"
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                                onClick={() => setShowPayment(false)}
                            >
                                {t('common.cancel', {}, 'Cancel')}
                            </button>
                            <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
                                {t('common.save', {}, 'Save')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {showCreateInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
                    <form
                        className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6 dark:bg-slate-900"
                        onSubmit={submitManualInvoice}
                    >
                        <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                            Issue Fee Invoice (Exam / Session / Admission / Custom)
                        </h2>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Fee Category</label>
                                <select
                                    value={invoiceForm.fee_type}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, fee_type: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    {(feeTypes.length > 0
                                        ? feeTypes
                                        : [
                                              { value: 'exam_fee', label: 'Exam fee' },
                                              { value: 'session_fee', label: 'Session fee' },
                                              { value: 'admission', label: 'Admission fee' },
                                              { value: 'monthly_tuition', label: 'Monthly tuition' },
                                          ]
                                    ).map((ft) => (
                                        <option key={ft.value} value={ft.value}>
                                            {ft.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Target Scope</label>
                                <select
                                    value={invoiceForm.target_scope}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, target_scope: e.target.value as 'class' | 'student' })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <option value="class">Entire Active Class</option>
                                    <option value="student">Single Student</option>
                                </select>
                            </div>
                        </div>

                        {invoiceForm.target_scope === 'class' ? (
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Class</label>
                                <select
                                    value={invoiceForm.class_id}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, class_id: e.target.value })}
                                    required
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ) : (
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Student</label>
                                <select
                                    value={invoiceForm.student_id}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, student_id: e.target.value })}
                                    required
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    {students.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Title (English)</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Half Yearly Exam Fee 2026"
                                    value={invoiceForm.title_en}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, title_en: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">শিরোনাম (বাংলা - ঐচ্ছিক)</label>
                                <input
                                    type="text"
                                    placeholder="যেমন: অর্ধ-বার্ষিক পরীক্ষার ফি ২০২৬"
                                    value={invoiceForm.title_bn}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, title_bn: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Amount (৳)</label>
                                <input
                                    type="number"
                                    min="1"
                                    step="0.01"
                                    required
                                    value={invoiceForm.amount}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Due Date</label>
                                <input
                                    type="date"
                                    required
                                    value={invoiceForm.due_date}
                                    onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-3">
                            <button
                                type="button"
                                onClick={() => setShowCreateInvoice(false)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                                Create Invoice(s)
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {waiverInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-2 sm:p-4">
                    <form
                        className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6 dark:bg-slate-900"
                        onSubmit={submitWaiver}
                    >
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            Discount / Fee Waiver: {waiverInvoice.invoice_number}
                        </h2>
                        <p className="text-xs text-slate-500">
                            Original amount: ৳{waiverInvoice.amount.toLocaleString()} ({waiverInvoice.student_name})
                        </p>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Discount Amount (৳)</label>
                            <input
                                type="number"
                                min="0"
                                max={waiverInvoice.amount}
                                step="0.01"
                                value={waiverForm.discount_amount}
                                onChange={(e) => setWaiverForm({ ...waiverForm, discount_amount: e.target.value })}
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Reason (e.g. Stipend / Sibling / Poor Fund)</label>
                            <input
                                type="text"
                                value={waiverForm.waiver_reason}
                                onChange={(e) => setWaiverForm({ ...waiverForm, waiver_reason: e.target.value })}
                                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                            <input
                                type="checkbox"
                                checked={waiverForm.waive_full}
                                onChange={(e) => setWaiverForm({ ...waiverForm, waive_full: e.target.checked })}
                            />
                            Full Fee Waiver (mark invoice as Waived)
                        </label>
                        <div className="flex justify-end gap-2 pt-3">
                            <button
                                type="button"
                                onClick={() => setWaiverInvoice(null)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                                Apply Waiver
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {previewReceiptPayment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Receipt Preview — {previewReceiptPayment.receipt_number}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {previewReceiptPayment.student_name} • Template: {effectiveReceiptTemplate.name || 'Default'}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/admin/fees/payments/${previewReceiptPayment.id}/receipt${receiptTemplateId ? `?template_id=${receiptTemplateId}` : ''}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5 sm:py-2"
                                >
                                    Print Receipt ({effectiveReceiptTemplate.copy_mode} copy)
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setPreviewReceiptPayment(null)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 sm:py-2 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            <FeeReceiptSheet
                                school={effectiveSchool}
                                template={effectiveReceiptTemplate}
                                payment={previewReceiptPayment}
                            />
                        </div>
                    </div>
                </div>
            )}

            {receiptStudioOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
                    <form
                        onSubmit={saveReceiptTemplate}
                        className="flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl dark:bg-slate-900"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                                    {editingReceiptTemplate
                                        ? `Customize Fee Receipt Template: ${activeReceiptTemplate?.name}`
                                        : 'Create Fee Receipt Template'}
                                </h2>
                                <p className="hidden text-xs text-slate-500 sm:block">
                                    Customize copy mode, institutional branding, Taka-in-words, and signature blocks with real-time preview.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReceiptStudioOpen(false)}
                                className="shrink-0 rounded-lg border border-slate-300 p-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                aria-label="Close receipt studio"
                            >
                                <AppIcon name="close" className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex border-b border-slate-200 bg-slate-50 px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-slate-950/60">
                            <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setReceiptStudioMobileTab('edit')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        receiptStudioMobileTab === 'edit'
                                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Settings
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setReceiptStudioMobileTab('preview')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        receiptStudioMobileTab === 'preview'
                                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Live Preview
                                </button>
                            </div>
                        </div>

                        <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
                            <div
                                className={`space-y-4 border-b border-slate-200 p-4 sm:p-5 lg:col-span-5 lg:block lg:border-r lg:border-b-0 dark:border-slate-800 ${
                                    receiptStudioMobileTab === 'edit' ? 'block' : 'hidden'
                                }`}
                            >
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Template Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={rcptForm.data.name}
                                            onChange={(e) => rcptForm.setData('name', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Receipt Style</label>
                                        <select
                                            value={rcptForm.data.style}
                                            onChange={(e) => rcptForm.setData('style', e.target.value as FeeReceiptTemplateConfig['style'])}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="standard_dual">Standard Formal A4 Voucher</option>
                                            <option value="modern_voucher">Modern Banner Voucher</option>
                                            <option value="compact_pos">Compact Counter / POS Slip</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Copies Per Print</label>
                                        <select
                                            value={rcptForm.data.copy_mode}
                                            onChange={(e) => rcptForm.setData('copy_mode', e.target.value as FeeReceiptTemplateConfig['copy_mode'])}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="dual">Dual (Student + Office Copy)</option>
                                            <option value="single">Single (Student Copy Only)</option>
                                            <option value="triple">Triple (Student + Accounts + Office)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Accent Color</label>
                                        <input
                                            type="color"
                                            value={rcptForm.data.accent_color}
                                            onChange={(e) => rcptForm.setData('accent_color', e.target.value)}
                                            className="mt-1 h-9 w-full cursor-pointer rounded-md border border-slate-300 p-1"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Header Title (EN)</label>
                                        <input
                                            type="text"
                                            required
                                            value={rcptForm.data.header_title_en}
                                            onChange={(e) => rcptForm.setData('header_title_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Header Title (বাংলা)</label>
                                        <input
                                            type="text"
                                            required
                                            value={rcptForm.data.header_title_bn}
                                            onChange={(e) => rcptForm.setData('header_title_bn', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Officer Signature (EN)</label>
                                        <input
                                            type="text"
                                            required
                                            value={rcptForm.data.officer_title_en}
                                            onChange={(e) => rcptForm.setData('officer_title_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Authority Title (EN)</label>
                                        <input
                                            type="text"
                                            required
                                            value={rcptForm.data.authority_title_en}
                                            onChange={(e) => rcptForm.setData('authority_title_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-200">
                                    {[
                                        ['show_logo', 'Show School Logo & Seal'],
                                        ['show_watermark', 'Show School Watermark'],
                                        ['show_father_name', "Show Father's Name"],
                                        ['show_invoice_breakdown', 'Itemized Fee Table'],
                                        ['show_balance_due', 'Show Remaining Due'],
                                        ['show_amount_in_words', 'Show Taka in Words'],
                                        ['show_collected_by', 'Show Collected By Staff'],
                                        ['is_default', 'Set as Default Template'],
                                    ].map(([field, label]) => (
                                        <label key={field} className="flex items-center gap-2 rounded border border-slate-200 p-2 dark:border-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(rcptForm.data[field as keyof typeof rcptForm.data])}
                                                onChange={(e) => rcptForm.setData(field as keyof typeof rcptForm.data, e.target.checked as never)}
                                            />
                                            <span>{label}</span>
                                        </label>
                                    ))}
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Footer Note (English)</label>
                                        <textarea
                                            rows={2}
                                            value={rcptForm.data.footer_note_en}
                                            onChange={(e) => rcptForm.setData('footer_note_en', e.target.value)}
                                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Footer Note (বাংলা)</label>
                                        <textarea
                                            rows={2}
                                            value={rcptForm.data.footer_note_bn}
                                            onChange={(e) => rcptForm.setData('footer_note_bn', e.target.value)}
                                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div
                                className={`min-w-0 bg-slate-100 p-3 sm:p-5 lg:col-span-7 lg:block dark:bg-slate-950 ${
                                    receiptStudioMobileTab === 'preview' ? 'block' : 'hidden'
                                }`}
                            >
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                                        Live Money Receipt Studio Preview (Student Copy)
                                    </span>
                                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
                                        {rcptForm.data.copy_mode} Copy on Print
                                    </span>
                                </div>
                                <FeeReceiptSheet
                                    school={effectiveSchool}
                                    template={rcptForm.data}
                                    payment={selectedPreviewPayment}
                                    singleCopyOnly
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setReceiptStudioOpen(false)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={rcptForm.processing}
                                className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                            >
                                {rcptForm.processing ? 'Saving…' : 'Save Receipt Template'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </DashboardLayout>
    );
}
