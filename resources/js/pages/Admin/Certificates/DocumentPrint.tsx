import { Head, Link, usePage } from '@inertiajs/react';
import { CertificateSheet, type CertificateStudentData } from '@/components/CertificateSheet';
import type { SchoolInfo } from '@/components/DocumentBranding';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';

interface Props {
    school?: SchoolInfo;
    template?: DocumentTemplateConfig;
    type: 'tc' | 'testimonial' | 'studentship';
    serialNo: string;
    issueDate: string;
    remarks: string | null;
    reason: string | null;
    student: CertificateStudentData;
    backUrl: string;
}

export default function DocumentPrint({
    school,
    template,
    type,
    serialNo,
    issueDate,
    remarks,
    student,
    backUrl,
}: Props) {
    const sharedSchool = (usePage().props as { school?: SchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_DOCUMENT_TEMPLATES.certificate;

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`${type.toUpperCase()} Certificate — ${student.name_en}`} />

            <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="min-w-0">
                    <Link href={backUrl} className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Template: {effectiveTemplate.name || 'Default Certificate'} • Ref: {serialNo}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto"
                >
                    Print / Save Certificate PDF
                </button>
            </div>

            <div className="mx-auto max-w-4xl">
                <CertificateSheet
                    school={effectiveSchool}
                    template={effectiveTemplate}
                    type={type}
                    serialNo={serialNo}
                    issueDate={issueDate}
                    remarks={remarks}
                    student={student}
                />
            </div>
        </div>
    );
}
