import { Head, Link, router, usePage } from '@inertiajs/react';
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
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { QuestionPaperSheet, type QuestionPaperData } from '@/components/QuestionPaperSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface PaperRow extends QuestionPaperData {
    items_count: number;
    has_attachment: boolean;
    attachment_name?: string | null;
    review_notes?: string | null;
    exam_name?: string | null;
    subject_name?: string | null;
    submitter_name?: string | null;
    reviewer_name?: string | null;
    submitted_at?: string | null;
}

interface Props {
    school?: SchoolInfo;
    papers: {
        data: PaperRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    exams: Array<{ id: number; name_en: string }>;
    templates?: DocumentTemplate[];
    filters: { status: string | null; exam_id: number | null; template_id?: number | null };
    stats: { submitted: number; approved: number; printed: number; draft: number };
    sidebar: SidebarConfig;
}

const SAMPLE_QUESTION_PAPER: QuestionPaperData = {
    id: 0,
    title_en: 'Half Yearly Examination — Mathematics (Sample)',
    title_bn: 'অর্ধ-বার্ষিক পরীক্ষা — গণিত',
    language: 'bn',
    term_label: 'Half Yearly Examination 2026',
    exam_name_en: 'Half Yearly Examination',
    exam_name_bn: 'অর্ধ-বার্ষিক পরীক্ষা',
    session_name: '2026',
    subject_name_en: 'Mathematics',
    subject_name_bn: 'গণিত',
    subject_code: '109',
    class_label: 'Class 9 - A',
    time_allowed_minutes: 150,
    full_marks: 100,
    pass_marks: 33,
    instructions_en: 'Answer any 5 Creative Questions (CQ) from Part A and all 30 MCQs from Part B.',
    instructions_bn: 'সৃজনশীল অংশ থেকে যেকোনো ৫টি এবং বহুনির্বাচনি অংশের ৩০টি প্রশ্নের উত্তর দাও।',
    status: 'approved',
    print_layout: 'single',
    items: [
        {
            id: 1,
            sort_order: 1,
            section_label: 'Part A — Creative Questions (সৃজনশীল)',
            question_type: 'cq',
            marks: 10,
            stem_text: 'If a + b = 7 and ab = 10, find the values related to the algebraic expressions below:',
            sub_questions: [
                { label: 'ক', text: 'Determine the value of a - b.', marks: 2 },
                { label: 'খ', text: 'Prove that a² + b² = 29.', marks: 4 },
                { label: 'গ', text: 'Find the value of a³ + b³.', marks: 4 },
            ],
            options: {},
            correct_answer: null,
        },
    ],
};

export default function AdminQuestionPapersIndex({ school, papers, exams, templates = [], filters, stats, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { flash?: { message?: string }; school?: SchoolInfo };
    const flash = pageProps.flash?.message;
    const effectiveSchool: SchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [templateId, setTemplateId] = useState(
        filters.template_id ? String(filters.template_id) : templates[0]?.id ? String(templates[0].id) : '',
    );
    const activeTemplate = templates.find((t) => String(t.id) === String(templateId)) ?? templates[0];
    const effectiveTemplate: DocumentTemplateConfig = activeTemplate ?? FALLBACK_DOCUMENT_TEMPLATES.question_paper;

    const [previewPaper, setPreviewPaper] = useState<PaperRow | null>(null);
    const [studioOpen, setStudioOpen] = useState(false);
    const [editingStudioTpl, setEditingStudioTpl] = useState<DocumentTemplate | null>(null);
    const [reviewModalPaper, setReviewModalPaper] = useState<PaperRow | null>(null);
    const [reviewStatus, setReviewStatus] = useState<'approved' | 'revision_requested' | 'printed'>('approved');
    const [reviewNotes, setReviewNotes] = useState('');

    useEffect(() => {
        if (templates.length > 0 && !templates.some((t) => String(t.id) === String(templateId))) {
            setTemplateId(String(templates[0].id));
        }
    }, [templates, templateId]);

    function applyFilters(nextStatus: string, nextExamId: string) {
        router.get(
            '/admin/question-papers',
            { status: nextStatus || undefined, exam_id: nextExamId || undefined },
            { preserveState: false },
        );
    }

    function openReview(paper: PaperRow, status: 'approved' | 'revision_requested' | 'printed') {
        setReviewModalPaper(paper);
        setReviewStatus(status);
        setReviewNotes(paper.review_notes ?? '');
    }

    function submitReview(e: React.FormEvent) {
        e.preventDefault();
        if (!reviewModalPaper) return;
        router.post(
            `/admin/question-papers/${reviewModalPaper.id}/review`,
            { status: reviewStatus, review_notes: reviewNotes },
            {
                preserveScroll: true,
                onSuccess: () => setReviewModalPaper(null),
            },
        );
    }

    return (
        <DashboardLayout>
            <Head title="Question Paper Bank & Print Studio" />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Examination Controller Desk
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Question Paper Bank, Moderation &amp; Print (প্রশ্নপত্র ব্যাংক)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Review teacher-submitted question papers, approve for exam hall printing, or request revisions.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {templates.length > 0 && (
                            <select
                                aria-label="Question Paper Print Template"
                                value={templateId}
                                onChange={(e) => setTemplateId(e.target.value)}
                                className="h-9 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
                            onClick={() => {
                                setEditingStudioTpl(activeTemplate ?? null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-3.5 w-3.5" />
                            Customize Template
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingStudioTpl(null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="plus" className="h-3.5 w-3.5" />
                            New Template
                        </button>
                        <Link
                            href="/admin/question-papers/create"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700"
                        >
                            <AppIcon name="plus" className="h-4 w-4" />
                            Compose Question Paper
                        </Link>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    {[
                        ['Awaiting Review', stats.submitted, 'text-sky-600'],
                        ['Approved Ready', stats.approved, 'text-emerald-600'],
                        ['Printed', stats.printed, 'text-indigo-600'],
                        ['Teacher Drafts', stats.draft, 'text-slate-600'],
                    ].map(([label, val, color]) => (
                        <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                            <div className="text-xs font-medium text-slate-500">{label}</div>
                            <div className={`mt-1 text-2xl font-bold ${color}`}>{val}</div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <select
                        value={filters.status ?? ''}
                        onChange={(e) => applyFilters(e.target.value, String(filters.exam_id ?? ''))}
                        className="h-9 rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                        <option value="">All Statuses</option>
                        <option value="submitted">Submitted for Review</option>
                        <option value="revision_requested">Revision Requested</option>
                        <option value="approved">Approved</option>
                        <option value="printed">Printed</option>
                        <option value="draft">Draft</option>
                    </select>
                    <select
                        value={filters.exam_id ?? ''}
                        onChange={(e) => applyFilters(String(filters.status ?? ''), e.target.value)}
                        className="h-9 rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                        <option value="">All Examinations</option>
                        {exams.map((ex) => (
                            <option key={ex.id} value={ex.id}>
                                {ex.name_en}
                            </option>
                        ))}
                    </select>
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                <tr>
                                    <th className="px-4 py-3">Paper &amp; Teacher</th>
                                    <th className="px-4 py-3">Exam / Class / Subject</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Moderation &amp; Print</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {papers.data.map((paper) => (
                                    <tr key={paper.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{paper.title_en}</div>
                                            <div className="text-xs text-slate-500">
                                                Submitted by: <span className="font-medium">{paper.submitter_name}</span> • {paper.items_count} Qs ({paper.full_marks} marks)
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div className="font-medium">{paper.subject_name}</div>
                                            <div className="text-slate-500">
                                                {paper.exam_name || 'General'} {paper.class_label ? `• ${paper.class_label}` : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                                {paper.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setPreviewPaper(paper)}
                                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                            >
                                                <AppIcon name="eye" className="h-3 w-3" />
                                                Preview
                                            </button>
                                            <Link
                                                href={`/admin/question-papers/${paper.id}/print?mark_printed=1${templateId ? `&template_id=${templateId}` : ''}`}
                                                className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                                            >
                                                Print Exam Paper
                                            </Link>
                                            <Link
                                                href={`/admin/question-papers/${paper.id}/print?answers=1${templateId ? `&template_id=${templateId}` : ''}`}
                                                className="inline-flex items-center rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                                            >
                                                Answer Key
                                            </Link>
                                            {paper.status !== 'approved' && (
                                                <button
                                                    type="button"
                                                    onClick={() => openReview(paper, 'approved')}
                                                    className="inline-flex items-center rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                                >
                                                    Approve
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => openReview(paper, 'revision_requested')}
                                                className="text-xs font-medium text-amber-700 hover:underline"
                                            >
                                                Revision
                                            </button>
                                            <Link
                                                href={`/admin/question-papers/${paper.id}/edit`}
                                                className="text-xs font-medium text-accent-600 hover:underline"
                                            >
                                                Edit
                                            </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {papers.data.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-12 text-center text-sm text-slate-500">
                                            No question papers match this filter.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={papers.links} from={papers.from} to={papers.to} total={papers.total} />
                </section>
            </div>

            {reviewModalPaper && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
                    <form onSubmit={submitReview} className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:p-6 dark:bg-slate-900">
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            Moderation Decision: {reviewModalPaper.title_en}
                        </h2>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Status</label>
                            <select
                                value={reviewStatus}
                                onChange={(e) => setReviewStatus(e.target.value as typeof reviewStatus)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="approved">Approve for Printing</option>
                                <option value="revision_requested">Request Revision from Teacher</option>
                                <option value="printed">Mark Printed</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">
                                Review Notes {reviewStatus === 'revision_requested' ? '(required)' : '(optional)'}
                            </label>
                            <textarea
                                rows={3}
                                required={reviewStatus === 'revision_requested'}
                                value={reviewNotes}
                                onChange={(e) => setReviewNotes(e.target.value)}
                                className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setReviewModalPaper(null)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="rounded-md bg-accent-600 px-4 py-1.5 text-sm font-semibold text-white">
                                Save Decision
                            </button>
                        </div>
                    </form>
                </div>
            )}
            {previewPaper && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Question Paper Preview — {previewPaper.title_en}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Template: {effectiveTemplate.name || 'Default'}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/admin/question-papers/${previewPaper.id}/print?mark_printed=1${templateId ? `&template_id=${templateId}` : ''}`}
                                    className="rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5"
                                >
                                    Print Exam Paper
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setPreviewPaper(null)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            <QuestionPaperSheet
                                school={effectiveSchool}
                                template={effectiveTemplate}
                                paper={previewPaper}
                            />
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={studioOpen}
                documentType="question_paper"
                editingTemplate={editingStudioTpl}
                onClose={() => setStudioOpen(false)}
                renderPreview={(draft) => (
                    <QuestionPaperSheet
                        school={effectiveSchool}
                        template={draft}
                        paper={papers.data[0] ?? SAMPLE_QUESTION_PAPER}
                    />
                )}
            />
        </DashboardLayout>
    );
}
