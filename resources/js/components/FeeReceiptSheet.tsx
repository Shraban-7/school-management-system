import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    amountInWordsTaka,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';

export type FeeReceiptSchoolInfo = SchoolInfo;

export interface FeeReceiptTemplateConfig {
    id?: number;
    name?: string;
    style: 'standard_dual' | 'modern_voucher' | 'compact_pos';
    header_title_en: string;
    header_title_bn: string;
    sub_header_en: string | null;
    sub_header_bn: string | null;
    accent_color: string;
    copy_mode: 'dual' | 'single' | 'triple';
    show_logo: boolean;
    show_watermark: boolean;
    show_father_name: boolean;
    show_invoice_breakdown: boolean;
    show_balance_due: boolean;
    show_amount_in_words: boolean;
    show_collected_by: boolean;
    footer_note_en: string | null;
    footer_note_bn: string | null;
    officer_title_en: string;
    officer_title_bn: string;
    authority_title_en: string;
    authority_title_bn: string;
    is_default?: boolean;
}

export interface FeeReceiptPaymentData {
    id: number;
    receipt_number: string;
    amount: number;
    payment_method: string;
    reference_number: string | null;
    paid_at: string | null;
    remarks: string | null;
    recorded_by: string;
    invoice: {
        invoice_number: string;
        title_en: string;
        amount: number;
        discount_amount: number;
        paid_amount: number;
        balance: number;
    } | null;
    student: {
        id?: number;
        student_uid?: string | null;
        name_en?: string;
        name_bn?: string | null;
        roll_number?: string;
        father_name_en?: string | null;
        father_name_bn?: string | null;
        class_label?: string | null;
        session_name?: string | null;
    };
}

interface FeeReceiptSheetProps {
    school: FeeReceiptSchoolInfo;
    template: FeeReceiptTemplateConfig;
    payment: FeeReceiptPaymentData;
    singleCopyOnly?: boolean;
}

const COPY_LABELS: Record<'single' | 'dual' | 'triple', string[]> = {
    single: ['STUDENT COPY (শিক্ষার্থীর কপি)'],
    dual: ['STUDENT COPY (শিক্ষার্থীর কপি)', 'OFFICE COPY (অফিস কপি)'],
    triple: ['STUDENT COPY (শিক্ষার্থীর কপি)', 'ACCOUNTS COPY (হিসাব কপি)', 'OFFICE COPY (অফিস কপি)'],
};

export function FeeReceiptSheet({
    school,
    template,
    payment,
    singleCopyOnly = false,
}: FeeReceiptSheetProps) {
    const isModern = template.style === 'modern_voucher';
    const isCompactPos = template.style === 'compact_pos';

    const copies = singleCopyOnly
        ? [COPY_LABELS[template.copy_mode]?.[0] ?? 'STUDENT COPY (শিক্ষার্থীর কপি)']
        : COPY_LABELS[template.copy_mode] ?? COPY_LABELS.dual;

    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const studentNameBn = distinctBn(payment.student.name_en, payment.student.name_bn);
    const fatherNameBn = distinctBn(payment.student.father_name_en, payment.student.father_name_bn);
    const headmasterNameBn = distinctBn(school.headmaster_name_en, school.headmaster_name_bn);

    const netInvoiceAmount = payment.invoice
        ? Math.max(0, payment.invoice.amount - payment.invoice.discount_amount)
        : payment.amount;

    const contactLine = [
        school.address,
        school.eiin_number ? `EIIN: ${school.eiin_number}` : '',
        school.phone ? `Tel: ${school.phone}` : '',
        school.email,
    ]
        .filter(Boolean)
        .join(' • ');

    return (
        <div className={isCompactPos ? 'mx-auto max-w-md space-y-5' : 'space-y-6'}>
            {copies.map((copyLabel, idx) => (
                <article
                    key={copyLabel}
                    style={{ borderColor: template.accent_color }}
                    className={`print-avoid-break relative overflow-hidden bg-white text-slate-900 ${
                        isCompactPos
                            ? 'rounded-lg border-2 border-dashed p-3.5 sm:p-4'
                            : isModern
                              ? 'rounded-xl border-2 p-4 shadow-sm sm:p-6'
                              : 'rounded-lg border-2 p-4 sm:p-6'
                    } print:shadow-none`}
                >
                    {/* Watermark */}
                    {template.show_watermark && (
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.04]">
                            {template.show_logo && (
                                <SchoolLogoGraphic
                                    logoUrl={school.logo_url}
                                    schoolName={school.name_en}
                                    className="h-24 w-24 object-contain"
                                />
                            )}
                            {school.name_en && (
                                <span className="-rotate-12 text-center text-3xl font-black tracking-widest uppercase">
                                    {school.name_en}
                                </span>
                            )}
                        </div>
                    )}

                    {/* Header */}
                    {isModern ? (
                        <header
                            style={{ backgroundColor: template.accent_color }}
                            className={`relative mb-4 flex flex-wrap items-center justify-between gap-3 text-white ${
                                isCompactPos
                                    ? '-mx-3.5 -mt-3.5 px-3.5 py-3 sm:-mx-4 sm:-mt-4 sm:px-4'
                                    : '-mx-4 -mt-4 px-4 py-3.5 sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-4'
                            }`}
                        >
                            <div className="flex flex-1 items-center gap-3">
                                {template.show_logo && (
                                    <div className="shrink-0 rounded-lg bg-white p-1 shadow-xs">
                                        <SchoolLogoGraphic
                                            logoUrl={school.logo_url}
                                            schoolName={school.name_en}
                                            className="h-11 w-11 rounded object-contain"
                                        />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                                        {school.name_en || 'Institution Name'}
                                    </h2>
                                    {schoolNameBn && <p className="text-xs opacity-90">{schoolNameBn}</p>}
                                    {contactLine && <p className="text-[10px] opacity-85">{contactLine}</p>}
                                </div>
                            </div>
                            <div className="shrink-0 text-right">
                                <div className="rounded bg-white/15 px-2.5 py-1 text-xs font-extrabold uppercase">
                                    {template.header_title_en}
                                    {template.header_title_bn ? ` (${template.header_title_bn})` : ''}
                                </div>
                                <div className="mt-1 text-[10px] font-semibold opacity-90">{copyLabel}</div>
                            </div>
                        </header>
                    ) : (
                        <header
                            style={{ borderBottomColor: template.accent_color }}
                            className="relative flex flex-wrap items-start justify-between gap-3 border-b-2 pb-3"
                        >
                            <div className="flex flex-1 items-center gap-3">
                                {template.show_logo && (
                                    <SchoolLogoGraphic
                                        logoUrl={school.logo_url}
                                        schoolName={school.name_en}
                                        className={`${isCompactPos ? 'h-10 w-10' : 'h-12 w-12'} shrink-0 rounded object-contain`}
                                    />
                                )}
                                <div className="min-w-0">
                                    <h2
                                        style={{ color: template.accent_color }}
                                        className={`${isCompactPos ? 'text-base' : 'text-lg'} font-extrabold`}
                                    >
                                        {school.name_en || 'Institution Name'}
                                    </h2>
                                    {schoolNameBn && (
                                        <p className="text-xs font-semibold text-slate-700">{schoolNameBn}</p>
                                    )}
                                    {contactLine && <p className="text-[10px] text-slate-600">{contactLine}</p>}
                                </div>
                            </div>
                            <div className="shrink-0 text-right">
                                <div
                                    style={{ backgroundColor: template.accent_color }}
                                    className="inline-block rounded px-2.5 py-1 text-xs font-bold text-white uppercase"
                                >
                                    {template.header_title_en}
                                    {template.header_title_bn ? ` (${template.header_title_bn})` : ''}
                                </div>
                                <div className="mt-1 text-[10px] font-semibold text-slate-500">{copyLabel}</div>
                            </div>
                        </header>
                    )}

                    {(template.sub_header_en || template.sub_header_bn) && (
                        <p className="relative mt-1.5 text-center text-[10px] font-semibold text-slate-500">
                            {template.sub_header_en}
                            {template.sub_header_bn ? ` • ${template.sub_header_bn}` : ''}
                        </p>
                    )}

                    {/* Payment & Student Meta */}
                    <div
                        className={`relative mt-3 grid gap-2 text-xs ${
                            isCompactPos ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
                        }`}
                    >
                        <div>
                            <span className="text-slate-500">Receipt No: </span>
                            <strong style={{ color: template.accent_color }} className="font-mono">
                                {payment.receipt_number}
                            </strong>
                        </div>
                        <div>
                            <span className="text-slate-500">Date: </span>
                            <strong className="font-mono">{payment.paid_at || '—'}</strong>
                        </div>
                        <div>
                            <span className="text-slate-500">Method: </span>
                            <strong>{payment.payment_method}</strong>
                            {payment.reference_number && (
                                <span className="ml-1 font-mono text-[11px]">({payment.reference_number})</span>
                            )}
                        </div>
                        <div className={isCompactPos ? '' : 'sm:col-span-2'}>
                            <span className="text-slate-500">Student Name: </span>
                            <strong className="text-slate-950">{payment.student.name_en || '—'}</strong>
                            {studentNameBn && <span className="ml-1 text-slate-700">({studentNameBn})</span>}
                        </div>
                        <div>
                            <span className="text-slate-500">Roll / Class: </span>
                            <strong>
                                {payment.student.roll_number || '—'} • {payment.student.class_label || '—'}
                            </strong>
                        </div>
                        {template.show_father_name && payment.student.father_name_en && (
                            <div className={isCompactPos ? '' : 'sm:col-span-2'}>
                                <span className="text-slate-500">Father&apos;s Name: </span>
                                <span className="font-medium">
                                    {payment.student.father_name_en}
                                    {fatherNameBn ? ` (${fatherNameBn})` : ''}
                                </span>
                            </div>
                        )}
                        {payment.student.session_name && (
                            <div>
                                <span className="text-slate-500">Session: </span>
                                <span className="font-medium">{payment.student.session_name}</span>
                            </div>
                        )}
                    </div>

                    {/* Fee Particulars Table or Summary */}
                    {template.show_invoice_breakdown ? (
                        <div className="relative mt-4 overflow-x-auto">
                            <table className="min-w-full border-collapse border border-slate-300 text-xs">
                                <thead className="bg-slate-100 font-bold text-slate-700">
                                    <tr>
                                        <th className="border border-slate-300 px-3 py-1.5 text-left">Fee Description</th>
                                        <th className="border border-slate-300 px-3 py-1.5 text-right">Invoice Net</th>
                                        <th className="border border-slate-300 px-3 py-1.5 text-right">Paid Now (৳)</th>
                                        {template.show_balance_due && (
                                            <th className="border border-slate-300 px-3 py-1.5 text-right">Remaining Due</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="border border-slate-300 px-3 py-2">
                                            <div>
                                                {payment.invoice
                                                    ? `${payment.invoice.invoice_number} — ${payment.invoice.title_en}`
                                                    : 'General Fee Deposit'}
                                            </div>
                                            {payment.invoice && payment.invoice.discount_amount > 0 && (
                                                <div className="text-[10px] text-slate-500">
                                                    Gross: ৳{payment.invoice.amount.toLocaleString()} • Waiver/Discount: ৳
                                                    {payment.invoice.discount_amount.toLocaleString()}
                                                </div>
                                            )}
                                        </td>
                                        <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                                            ৳{netInvoiceAmount.toLocaleString()}
                                        </td>
                                        <td className="border border-slate-300 px-3 py-2 text-right font-mono font-extrabold text-emerald-700">
                                            ৳{payment.amount.toLocaleString()}
                                        </td>
                                        {template.show_balance_due && (
                                            <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                                                ৳{(payment.invoice?.balance ?? 0).toLocaleString()}
                                            </td>
                                        )}
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs">
                            <span className="font-semibold text-slate-700">
                                {payment.invoice ? payment.invoice.title_en : 'Fee Payment Received'}
                            </span>
                            <span className="font-mono text-sm font-extrabold text-emerald-700">
                                ৳{payment.amount.toLocaleString()}
                            </span>
                        </div>
                    )}

                    {/* Amount in Words */}
                    {template.show_amount_in_words && (
                        <div className="relative mt-2.5 rounded bg-slate-50 px-3 py-1.5 text-[11px] text-slate-700">
                            <span className="font-semibold text-slate-500">In Words: </span>
                            <strong className="text-slate-900">{amountInWordsTaka(payment.amount)}</strong>
                        </div>
                    )}

                    {payment.remarks && (
                        <p className="relative mt-1.5 text-[10px] text-slate-600">
                            <span className="font-semibold">Remarks:</span> {payment.remarks}
                        </p>
                    )}

                    {/* Footer Notes */}
                    {(template.footer_note_en || template.footer_note_bn) && (
                        <div className="relative mt-2.5 border-t border-dashed border-slate-200 pt-2 text-[10px] text-slate-500">
                            {template.footer_note_bn && <p>{template.footer_note_bn}</p>}
                            {template.footer_note_en && <p>{template.footer_note_en}</p>}
                        </div>
                    )}

                    {/* Signatures & Seal */}
                    <footer className="relative mt-5 flex flex-wrap items-end justify-between gap-3 text-[10px] text-slate-600 sm:flex-nowrap sm:gap-4">
                        <div className="min-w-[7rem] flex-1 max-w-[10rem]">
                            {template.show_collected_by && (
                                <div className="mb-1 text-[10px]">
                                    Collected by: <strong className="text-slate-800">{payment.recorded_by}</strong>
                                </div>
                            )}
                            <div className="border-t border-slate-700 pt-1 text-center">
                                <div className="font-semibold text-slate-800">{template.officer_title_en}</div>
                                {template.officer_title_bn && (
                                    <div className="text-[9px] text-slate-500">{template.officer_title_bn}</div>
                                )}
                            </div>
                        </div>

                        {!isCompactPos && (
                            <OfficialSealStamp school={school} accentColor={template.accent_color} compact />
                        )}

                        {!isCompactPos && (
                            <div className="min-w-[7.5rem] flex-1 max-w-[11rem] text-center">
                                {school.headmaster_name_en && (
                                    <div className="mb-0.5 text-[9px] font-medium text-slate-700">
                                        {school.headmaster_name_en}
                                        {headmasterNameBn ? ` (${headmasterNameBn})` : ''}
                                    </div>
                                )}
                                <div className="border-t border-slate-700 pt-1">
                                    <div className="font-semibold text-slate-800">{template.authority_title_en}</div>
                                    {template.authority_title_bn && (
                                        <div className="text-[9px] text-slate-500">{template.authority_title_bn}</div>
                                    )}
                                </div>
                            </div>
                        )}
                    </footer>

                    {idx + 1 < copies.length && !isCompactPos && (
                        <div className="mt-4 border-t border-dashed border-slate-300 pt-1 text-center text-[9px] tracking-widest text-slate-400 uppercase">
                            ✂ Cut Along Dotted Line ✂
                        </div>
                    )}
                </article>
            ))}
        </div>
    );
}
