import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AppIcon from '@/components/AppIcon';
import {
    AdmissionFormSheet,
    type AdmissionApplicationData,
    type AdmissionSchoolInfo,
} from '@/components/AdmissionFormSheet';
import { useI18n } from '@/composables/useI18n';

interface Props {
    mode: 'filled' | 'blank';
    application: AdmissionApplicationData | null;
    school: AdmissionSchoolInfo;
    documentChecklist: Record<string, string>;
}

export default function AdmissionPrint({
    mode,
    application,
    school,
    documentChecklist,
}: Props) {
    const { isBangla } = useI18n();
    const pdfUrl =
        mode === 'filled' && application
            ? `/admin/admissions/${application.id}/pdf`
            : '/admin/admissions/blank-form/pdf';

    return (
        <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
            <Head
                title={
                    mode === 'filled' && application
                        ? `${isBangla ? 'ভর্তি ফর্ম' : 'Admission Form'} - ${application.application_no}`
                        : isBangla
                          ? 'খালি ভর্তি ফর্ম'
                          : 'Blank Admission Form'
                }
            />

            {/* Print Toolbar */}
            <div className="mx-auto mb-4 flex max-w-[794px] flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm print:hidden">
                <Link
                    href="/admin/admissions"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                    <AppIcon name="arrow-left" className="h-4 w-4" />
                    {isBangla ? 'ভর্তি ব্যবস্থাপনায় ফিরুন' : 'Back to Admissions'}
                </Link>
                <div className="flex items-center gap-2">
                    <a
                        href={pdfUrl}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        <AppIcon name="download" className="h-4 w-4" />
                        {isBangla ? 'পিডিএফ ডাউনলোড' : 'Download PDF'}
                    </a>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-700"
                    >
                        <AppIcon name="printer" className="h-4 w-4" />
                        {isBangla ? 'ফর্ম প্রিন্ট করুন' : 'Print Form'}
                    </button>
                </div>
            </div>

            <div className="px-3 print:px-0">
                <AdmissionFormSheet
                    mode={mode}
                    application={application}
                    school={school}
                    documentChecklist={documentChecklist}
                />
            </div>
        </div>
    );
}
