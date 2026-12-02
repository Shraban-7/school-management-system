import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import AppIcon from '@/components/AppIcon';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { TranscriptSheet, type TranscriptReport } from '@/components/TranscriptSheet';
import { useI18n } from '@/composables/useI18n';

export type Report = TranscriptReport;

interface ReportCardProps {
    report: Report;
    template?: DocumentTemplateConfig;
    templates?: DocumentTemplate[];
    backHref: string;
    pdfHref: string;
}

export default function ReportCard({
    report,
    template,
    templates = [],
    backHref,
    pdfHref,
}: ReportCardProps) {
    const { t, bi } = useI18n();
    const initialTpl = template ?? templates[0] ?? FALLBACK_DOCUMENT_TEMPLATES.transcript;
    const [selectedTplId, setSelectedTplId] = useState(
        initialTpl.id ? String(initialTpl.id) : templates[0]?.id ? String(templates[0].id) : '',
    );

    const activeTemplate: DocumentTemplateConfig =
        templates.find((tpl) => String(tpl.id) === String(selectedTplId)) ?? initialTpl;

    const resolvedPdfHref = (() => {
        if (!selectedTplId) return pdfHref;
        const base = pdfHref.split('?')[0];
        return `${base}?template_id=${selectedTplId}`;
    })();

    return (
        <div className="space-y-6">
            <header className="no-print flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link
                        href={backHref}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        title={t('common.back')}
                    >
                        <AppIcon name="arrow-left" className="h-5 w-5" />
                    </Link>
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {t('results.sheet')}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                            {bi(report.student.name_en, report.student.name_bn)}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {bi(report.exam.name_en, report.exam.name_bn)}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {templates.length > 0 && (
                        <select
                            aria-label="Transcript Template"
                            value={selectedTplId}
                            onChange={(e) => setSelectedTplId(e.target.value)}
                            className="h-9 max-w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            {templates.map((tpl) => (
                                <option key={tpl.id} value={tpl.id}>
                                    {tpl.name}{tpl.is_default ? ' ★' : ''}
                                </option>
                            ))}
                        </select>
                    )}
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                        Print Transcript
                    </button>
                    <a
                        href={resolvedPdfHref}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-700 sm:text-sm"
                    >
                        <AppIcon name="download" className="h-4 w-4" />
                        {t('results.download_pdf')}
                    </a>
                </div>
            </header>

            <TranscriptSheet report={report} template={activeTemplate} />
        </div>
    );
}
