import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface AssignmentRow {
    id: number;
    title_en: string;
    title_bn: string | null;
    description: string;
    assigned_date: string | null;
    due_date: string | null;
    class_label: string | null;
    subject_name: string | null;
    creator_name: string | null;
    attachment_name: string | null;
    has_attachment: boolean;
}

interface Props {
    assignments: {
        data: AssignmentRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    classes: Array<{ id: number; label: string; class_level: string }>;
    subjects: Array<{ id: number; name_en: string; class_level: string }>;
    canManage: boolean;
    routePrefix: string;
    filters: { class_id: number | null };
    sidebar: SidebarConfig;
}

export default function HomeworkIndex({ assignments, classes, subjects, canManage, routePrefix, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const flash = (usePage().props as { flash?: { message?: string } }).flash?.message;

    const form = useForm({
        class_id: classes[0]?.id ? String(classes[0].id) : '',
        subject_id: subjects[0]?.id ? String(subjects[0].id) : '',
        title_en: '',
        title_bn: '',
        description: '',
        assigned_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
        attachment: null as File | null,
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(routePrefix, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('title_en', 'title_bn', 'description', 'attachment'),
        });
    }

    return (
        <DashboardLayout>
            <Head title="Homework & Class Assignments" />

            <div className="space-y-6">
                <header>
                    <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Academics</p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                        Homework &amp; Assignments (বাড়ির কাজ)
                    </h1>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <div className={`grid gap-6 ${canManage ? 'lg:grid-cols-3' : ''}`}>
                    {canManage && (
                        <form
                            onSubmit={submit}
                            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <h2 className="text-sm font-bold uppercase text-slate-900 dark:text-slate-100">Publish Homework</h2>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Class / Section</label>
                                <select
                                    value={form.data.class_id}
                                    onChange={(e) => form.setData('class_id', e.target.value)}
                                    required
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                >
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Subject</label>
                                <select
                                    value={form.data.subject_id}
                                    onChange={(e) => form.setData('subject_id', e.target.value)}
                                    required
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                >
                                    {subjects.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name_en} (Class {s.class_level})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Title (English) *</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.title_en}
                                    onChange={(e) => form.setData('title_en', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Description *</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Assigned Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data.assigned_date}
                                        onChange={(e) => form.setData('assigned_date', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Due Date</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data.due_date}
                                        onChange={(e) => form.setData('due_date', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Worksheet Attachment (optional)</label>
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                    onChange={(e) => form.setData('attachment', e.target.files?.[0] ?? null)}
                                    className="mt-1 block w-full text-xs text-slate-600"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="w-full rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                            >
                                Publish Assignment
                            </button>
                        </form>
                    )}

                    <div className={`space-y-4 ${canManage ? 'lg:col-span-2' : ''}`}>
                        {assignments.data.map((hw) => (
                            <article key={hw.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <span className="inline-flex rounded bg-accent-50 px-2 py-0.5 text-[11px] font-semibold text-accent-700">
                                            {hw.class_label} • {hw.subject_name}
                                        </span>
                                        <h2 className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
                                            {hw.title_en}
                                        </h2>
                                    </div>
                                    <div className="text-right text-xs text-slate-500">
                                        <div>Due: <strong className="text-slate-900 dark:text-slate-200">{hw.due_date}</strong></div>
                                        <div>By {hw.creator_name}</div>
                                    </div>
                                </div>
                                <p className="mt-2 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{hw.description}</p>
                                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                                    {hw.has_attachment && (
                                        <a
                                            href={`${routePrefix}/${hw.id}/download`}
                                            className="font-semibold text-accent-600 hover:underline"
                                        >
                                            Download Worksheet ({hw.attachment_name})
                                        </a>
                                    )}
                                    {canManage && (
                                        <button
                                            type="button"
                                            onClick={() => router.delete(`${routePrefix}/${hw.id}`, { preserveScroll: true })}
                                            className="font-medium text-rose-600 hover:underline"
                                        >
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))}
                        {assignments.data.length === 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                                No homework assignments published yet.
                            </div>
                        )}
                        <Pagination links={assignments.links} from={assignments.from} to={assignments.to} total={assignments.total} />
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
