import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import type { SchoolInfo } from '@/components/DocumentBranding';
import { DocumentTemplateStudioModal } from '@/components/DocumentTemplateStudioModal';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { TranscriptSheet, type TranscriptReport } from '@/components/TranscriptSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

interface ExamRow {
    id: number;
    name_en: string;
    name_bn: string | null;
    exam_type: string;
    is_published: boolean;
    session_name: string | null;
    start_date: string | null;
}

interface Props {
    school?: SchoolInfo;
    transcriptTemplates?: DocumentTemplate[];
    exams: ExamRow[];
    sidebar: SidebarConfig;
}

function buildSampleReport(school: SchoolInfo): TranscriptReport {
    return {
        institution: school,
        exam: {
            id: 0,
            name_en: 'Annual Examination 2026',
            name_bn: 'বার্ষিক পরীক্ষা ২০২৬',
            exam_type: 'final',
            session_name: '2026',
        },
        student: {
            id: 0,
            name_en: 'Mehedi Hasan (Sample Transcript)',
            name_bn: 'মেহেদী হাসান',
            roll_number: '03',
            class_label: 'Class 9 - A',
            father_name: 'Md. Nazrul Islam',
            mother_name: 'Fatema Begum',
        },
        subjects: [
            {
                subject_id: 1,
                subject_en: 'Bangla 1st Paper',
                subject_bn: 'বাংলা ১ম পত্র',
                full_marks: 100,
                pass_marks: 33,
                written_marks: 62,
                mcq_marks: 24,
                practical_marks: null,
                total: 86,
                grade: 'A+',
                point: 5.0,
                passed: true,
                is_absent: false,
            },
            {
                subject_id: 2,
                subject_en: 'Mathematics',
                subject_bn: 'গণিত',
                full_marks: 100,
                pass_marks: 33,
                written_marks: 58,
                mcq_marks: 20,
                practical_marks: null,
                total: 78,
                grade: 'A',
                point: 4.0,
                passed: true,
                is_absent: false,
            },
        ],
        summary: {
            gpa: 4.5,
            grade: 'A',
            passed: true,
            total: 164,
            full_total: 200,
            subject_count: 2,
            failed_count: 0,
            has_marks: true,
        },
    };
}

export default function Index({ school, transcriptTemplates = [], exams, sidebar }: Props) {
    const { t, bi } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const sharedSchool = (usePage().props as { school?: SchoolInfo }).school;
    const effectiveSchool: SchoolInfo = school ?? sharedSchool ?? { name_en: 'Institution Name' };

    const [tplId, setTplId] = useState(transcriptTemplates[0]?.id ? String(transcriptTemplates[0].id) : '');
    const activeTpl = transcriptTemplates.find((tpl) => String(tpl.id) === String(tplId)) ?? transcriptTemplates[0];
    const effectiveTpl: DocumentTemplateConfig = activeTpl ?? FALLBACK_DOCUMENT_TEMPLATES.transcript;

    const [previewOpen, setPreviewOpen] = useState(false);
    const [studioOpen, setStudioOpen] = useState(false);
    const [editingTpl, setEditingTpl] = useState<DocumentTemplate | null>(null);

    useEffect(() => {
        if (transcriptTemplates.length > 0 && !transcriptTemplates.some((tpl) => String(tpl.id) === String(tplId))) {
            setTplId(String(transcriptTemplates[0].id));
        }
    }, [transcriptTemplates, tplId]);

    const sampleReport = buildSampleReport(effectiveSchool);

    return (
        <DashboardLayout>
            <Head title={t('results.title', {}, 'Results')} />

            <div className="space-y-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {t('sidebar.academic', {}, 'Academic')}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {t('results.title', {}, 'Results & gradesheets')}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {t('results.subtitle', {}, 'Select an exam to view tabulation, class ranking, and customizable PDF/print gradesheets.')}
                        </p>
                    </div>

                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                        {transcriptTemplates.length > 0 && (
                            <select
                                aria-label="Transcript Template"
                                value={tplId}
                                onChange={(e) => setTplId(e.target.value)}
                                className="h-9 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                {transcriptTemplates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                        {tpl.name}{tpl.is_default ? ' ★' : ''}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => setPreviewOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="eye" className="h-3.5 w-3.5" />
                            Preview Transcript
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingTpl(activeTpl ?? null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-3.5 w-3.5" />
                            Customize PDF Template
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingTpl(null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-2 text-xs font-semibold text-white hover:bg-accent-700"
                        >
                            <AppIcon name="plus" className="h-3.5 w-3.5" />
                            New Template
                        </button>
                    </div>
                </header>

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {exams.map((exam) => (
                        <Link
                            key={exam.id}
                            href={`/admin/results/${exam.id}`}
                            className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-accent-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-accent-700"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-950/40 dark:text-accent-400">
                                    <AppIcon name="graduation-cap" className="h-5 w-5" />
                                </div>
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                                        exam.is_published
                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                    }`}
                                >
                                    {exam.is_published ? t('exams.published', {}, 'Published') : t('exams.draft', {}, 'Draft')}
                                </span>
                            </div>
                            <h2 className="mt-4 font-semibold text-slate-900 dark:text-slate-100">
                                {bi(exam.name_en, exam.name_bn)}
                            </h2>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {exam.exam_type}
                                {exam.session_name && ` · ${exam.session_name}`}
                            </p>
                        </Link>
                    ))}

                    {exams.length === 0 && (
                        <div className="col-span-full rounded-xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                            {t('results.no_results', {}, 'No exams found. Create an exam and enter marks first.')}
                        </div>
                    )}
                </section>
            </div>

            {previewOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Academic Transcript &amp; PDF Preview
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Template: {effectiveTpl.name || 'Default'} ({effectiveTpl.style} style)
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewOpen(false)}
                                className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                                Close
                            </button>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            <TranscriptSheet report={sampleReport} template={effectiveTpl} />
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={studioOpen}
                documentType="transcript"
                editingTemplate={editingTpl}
                onClose={() => setStudioOpen(false)}
                renderPreview={(draft) => <TranscriptSheet report={sampleReport} template={draft} />}
            />
        </DashboardLayout>
    );
}
