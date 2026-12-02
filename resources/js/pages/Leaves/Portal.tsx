import { Head, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    leaves: {
        data: Array<{
            id: number;
            applicant_name: string | null;
            leave_type: string;
            start_date: string | null;
            end_date: string | null;
            days: number;
            reason: string;
            status: string;
            review_remarks: string | null;
        }>;
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    role: string;
    children?: Array<{ id: number; name_en: string; class_label: string }>;
    postUrl: string;
    sidebar: SidebarConfig;
}

export default function LeavePortal({ leaves, role, children = [], postUrl, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const flash = (usePage().props as { flash?: { message?: string } }).flash?.message;

    const form = useForm({
        student_id: children[0]?.id ? String(children[0].id) : '',
        leave_type: 'sick',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        reason: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post(postUrl, {
            preserveScroll: true,
            onSuccess: () => form.setData('reason', ''),
        });
    }

    return (
        <DashboardLayout>
            <Head title="Leave Applications" />

            <div className="space-y-6">
                <header>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                        Leave Applications (ছুটির আবেদন)
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Submit a leave request for Principal / Headmaster approval.
                    </p>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-3">
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <h2 className="text-sm font-bold uppercase text-slate-900 dark:text-slate-100">Apply for Leave</h2>
                        {role === 'parent' && children.length > 0 && (
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Child</label>
                                <select
                                    value={form.data.student_id}
                                    onChange={(e) => form.setData('student_id', e.target.value)}
                                    required
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                >
                                    {children.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name_en} ({c.class_label})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Leave Type</label>
                            <select
                                value={form.data.leave_type}
                                onChange={(e) => form.setData('leave_type', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="sick">Medical / Sick Leave</option>
                                <option value="casual">Casual Leave</option>
                                <option value="emergency">Family Emergency</option>
                                <option value="earned">Earned Leave</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">From Date</label>
                                <input
                                    type="date"
                                    required
                                    value={form.data.start_date}
                                    onChange={(e) => form.setData('start_date', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">To Date</label>
                                <input
                                    type="date"
                                    required
                                    value={form.data.end_date}
                                    onChange={(e) => form.setData('end_date', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Reason</label>
                            <textarea
                                rows={3}
                                required
                                value={form.data.reason}
                                onChange={(e) => form.setData('reason', e.target.value)}
                                className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                        >
                            Submit Application
                        </button>
                    </form>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                    <tr>
                                        <th className="px-4 py-3">Applicant / Type</th>
                                        <th className="px-4 py-3">Dates</th>
                                        <th className="px-4 py-3">Reason</th>
                                        <th className="px-4 py-3">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {leaves.data.map((l) => (
                                        <tr key={l.id}>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold">{l.applicant_name}</div>
                                                <div className="text-xs capitalize text-slate-500">{l.leave_type}</div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                {l.start_date} – {l.end_date} ({l.days}d)
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600">{l.reason}</td>
                                            <td className="px-4 py-3">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                                                    {l.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {leaves.data.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                                                No leave history yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination links={leaves.links} from={leaves.from} to={leaves.to} total={leaves.total} />
                    </section>
                </div>
            </div>
        </DashboardLayout>
    );
}
