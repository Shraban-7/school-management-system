import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface PaperRow {
    id: number;
    title_en: string;
    title_bn?: string | null;
    language: string;
    status: string;
    full_marks: number;
    time_allowed_minutes: number;
    items_count: number;
    has_attachment: boolean;
    attachment_name?: string | null;
    review_notes?: string | null;
    exam_name?: string | null;
    subject_name?: string | null;
    subject_code?: string | null;
    class_label?: string | null;
    submitted_at?: string | null;
}

interface Props {
    papers: {
        data: PaperRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    filters: { status: string | null };
    sidebar: SidebarConfig;
}

export default function TeacherQuestionPapersIndex({ papers, filters, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const flash = (usePage().props as { flash?: { message?: string } }).flash?.message;

    const statusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return 'bg-emerald-50 text-emerald-700';
            case 'printed':
                return 'bg-indigo-50 text-indigo-700';
            case 'submitted':
                return 'bg-sky-50 text-sky-700';
            case 'revision_requested':
                return 'bg-amber-50 text-amber-800';
            default:
                return 'bg-slate-100 text-slate-700';
        }
    };

    return (
        <DashboardLayout>
            <Head title="My Question Papers" />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Teacher Exam Studio
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Question Papers (প্রশ্নপত্র জমা ও প্রিন্ট)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Draft CQ/MCQ question papers, submit them for exam committee approval, and print directly.
                        </p>
                    </div>
                    <Link
                        href="/teacher/questions/create"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700"
                    >
                        <AppIcon name="plus" className="h-4 w-4" />
                        Create Question Paper
                    </Link>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {[
                        ['', 'All'],
                        ['draft', 'Draft'],
                        ['submitted', 'Submitted'],
                        ['revision_requested', 'Needs Revision'],
                        ['approved', 'Approved'],
                        ['printed', 'Printed'],
                    ].map(([val, label]) => (
                        <Link
                            key={val}
                            href={`/teacher/questions${val ? `?status=${val}` : ''}`}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                                (filters.status ?? '') === val
                                    ? 'bg-accent-600 text-white'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                            }`}
                        >
                            {label}
                        </Link>
                    ))}
                </div>

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                <tr>
                                    <th className="px-4 py-3">Question Title</th>
                                    <th className="px-4 py-3">Exam &amp; Subject</th>
                                    <th className="px-4 py-3">Marks / Qs</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {papers.data.map((paper) => (
                                    <tr key={paper.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{paper.title_en}</div>
                                            {paper.title_bn && <div className="text-xs text-slate-500">{paper.title_bn}</div>}
                                            {paper.review_notes && (
                                                <div className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
                                                    Reviewer note: {paper.review_notes}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div className="font-medium text-slate-800 dark:text-slate-200">{paper.subject_name}</div>
                                            <div className="text-slate-500">
                                                {paper.exam_name || 'General'} {paper.class_label ? `• ${paper.class_label}` : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div>{paper.full_marks} marks • {paper.time_allowed_minutes} min</div>
                                            <div className="text-slate-500">{paper.items_count} question(s)</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadge(paper.status)}`}>
                                                {paper.status.replace('_', ' ')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right space-x-2">
                                            <Link
                                                href={`/teacher/questions/${paper.id}/print`}
                                                className="inline-flex items-center rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                                            >
                                                Print View
                                            </Link>
                                            {['draft', 'revision_requested'].includes(paper.status) && (
                                                <>
                                                    <Link
                                                        href={`/teacher/questions/${paper.id}/edit`}
                                                        className="text-xs font-semibold text-accent-600 hover:underline"
                                                    >
                                                        Edit
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => router.post(`/teacher/questions/${paper.id}/submit`, {}, { preserveScroll: true })}
                                                        className="text-xs font-semibold text-emerald-700 hover:underline"
                                                    >
                                                        Submit
                                                    </button>
                                                </>
                                            )}
                                            {paper.has_attachment && (
                                                <a
                                                    href={`/teacher/questions/${paper.id}/attachment`}
                                                    className="text-xs text-slate-500 hover:underline"
                                                >
                                                    File
                                                </a>
                                            )}
                                            {paper.status === 'draft' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (confirm(`Delete "${paper.title_en}"?`)) {
                                                            router.delete(`/teacher/questions/${paper.id}`, { preserveScroll: true });
                                                        }
                                                    }}
                                                    className="text-xs font-medium text-rose-600 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {papers.data.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                                            No question papers created yet. Click &ldquo;Create Question Paper&rdquo; to compose your first paper.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={papers.links} from={papers.from} to={papers.to} total={papers.total} />
                </section>
            </div>
        </DashboardLayout>
    );
}
