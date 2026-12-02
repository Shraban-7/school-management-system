import { Head, Link, usePage } from '@inertiajs/react';
import {
    FeeReceiptSheet,
    type FeeReceiptPaymentData,
    type FeeReceiptSchoolInfo,
    type FeeReceiptTemplateConfig,
} from '@/components/FeeReceiptSheet';

interface Props {
    school?: FeeReceiptSchoolInfo;
    template?: FeeReceiptTemplateConfig;
    payment: FeeReceiptPaymentData;
    backUrl: string;
}

const FALLBACK_RECEIPT_TEMPLATE: FeeReceiptTemplateConfig = {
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
    footer_note_en: 'Fees once paid are non-refundable. Preserve this receipt as proof of payment.',
    footer_note_bn: 'একবার পরিশোধিত ফি ফেরতযোগ্য নয়। ভবিষ্যৎ প্রমাণের জন্য রসিদটি সংরক্ষণ করুন।',
    officer_title_en: 'Accounts Officer',
    officer_title_bn: 'হিসাবরক্ষক',
    authority_title_en: 'Headmaster / Principal',
    authority_title_bn: 'প্রধান শিক্ষক / অধ্যক্ষ',
};

export default function ReceiptPrint({ school, template, payment, backUrl }: Props) {
    const sharedSchool = (usePage().props as { school?: FeeReceiptSchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_RECEIPT_TEMPLATE;

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`Money Receipt ${payment.receipt_number}`} />

            <div className="no-print mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="min-w-0">
                    <Link href={backUrl} className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Template: {effectiveTemplate.name || 'Default'} • Mode: <span className="capitalize">{effectiveTemplate.copy_mode}</span> Copy
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto"
                >
                    Print Money Receipt (রসিদ প্রিন্ট)
                </button>
            </div>

            <div className="mx-auto max-w-3xl">
                <FeeReceiptSheet
                    school={effectiveSchool}
                    template={effectiveTemplate}
                    payment={payment}
                />
            </div>
        </div>
    );
}
