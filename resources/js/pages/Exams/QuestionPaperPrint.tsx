import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { SchoolInfo } from '@/components/DocumentBranding';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { QuestionPaperSheet, type QuestionPaperData } from '@/components/QuestionPaperSheet';

interface Props {
    school?: SchoolInfo;
    template?: DocumentTemplateConfig;
    paper: QuestionPaperData & {
        attachment_url: string | null;
        attachment_name: string | null;
    };
    showAnswers: boolean;
    isManager: boolean;
    backUrl: string;
}

export default function QuestionPaperPrint({
    school,
    template,
    paper,
    showAnswers: initialAnswers,
    backUrl,
}: Props) {
    const sharedSchool = (usePage().props as { school?: SchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_DOCUMENT_TEMPLATES.question_paper;

    const [twoColumn, setTwoColumn] = useState(
        effectiveTemplate.layout_mode === 'two_column' || paper.print_layout === 'two_column',
    );
    const [showAnswers, setShowAnswers] = useState(initialAnswers);

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`Question Paper — ${paper.title_en}`} />

            <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                    <Link href={backUrl} className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back
                    </Link>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input type="checkbox" checked={twoColumn} onChange={(e) => setTwoColumn(e.target.checked)} />
                        2-Column Exam Print
                    </label>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input type="checkbox" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
                        Include Answer Key
                    </label>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    {paper.attachment_url && (
                        <a
                            href={paper.attachment_url}
                            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:flex-none"
                        >
                            Download Attachment
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:flex-none"
                    >
                        Print / Save Question Paper PDF
                    </button>
                </div>
            </div>

            <div className="mx-auto max-w-4xl">
                <QuestionPaperSheet
                    school={effectiveSchool}
                    template={effectiveTemplate}
                    paper={paper}
                    twoColumnOverride={twoColumn}
                    showAnswers={showAnswers}
                />
            </div>
        </div>
    );
}
