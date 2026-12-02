import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface LeaveRow {
    id: number;
    applicant_type: string;
    applicant_name: string | null;
    class_label: string | null;
    leave_type: string;
    start_date: string | null;
    end_date: string | null;
    days: number;
    reason: string;
    status: string;
    reviewer_name: string | null;
}

interface Props {
    leaves: {
        data: LeaveRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    filters: { status: string | null };
    stats: { pending: number; approved: number; rejected: number };
    sidebar: SidebarConfig;
}

export default function AdminLeavesIndex({ leaves, filters, stats, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const flash = (usePage().props as { flash?: { message?: string } }).flash?.message;

    function decide(id: number, status: 'approved' | 'rejected') {
        router.post(`/admin/leaves/${id}/review`, { status }, { preserveScroll: true });
    }

    return (
        <DashboardLayout>
            <Head title="Leave Approvals" />

            <div className="space-y-6">
                <header>
                    <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Administration</p>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                        Leave Applications &amp; Approvals (ছুটির আবেদন)
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Approving a student leave automatically marks approved non-holiday dates as &ldquo;Leave&rdquo; in attendance.
                    </p>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="text-xs text-slate-500">Pending Review</div>
                        <div className="text-2xl font-bold text-amber-600">{stats.pending}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="text-xs text-slate-500">Approved</div>
                        <div className="text-2xl font-bold text-emerald-600">{stats.approved}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="text-xs text-slate-500">Rejected</div>
                        <div className="text-2xl font-bold text-rose-600">{stats.rejected}</div>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {[
                        ['', 'All'],
                        ['pending', 'Pending'],
                        ['approved', 'Approved'],
                        ['rejected', 'Rejected'],
                    ].map(([val, label]) => (
                        <Link
                            key={val}
                            href={`/admin/leaves${val ? `?status=${val}` : ''}`}
                            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                                (filters.status ?? '') === val
                                    ? 'bg-accent-600 text-white'
                                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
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
                                    <th className="px-4 py-3">Applicant</th>
                                    <th className="px-4 py-3">Leave Type &amp; Dates</th>
                                    <th className="px-4 py-3">Reason</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Decision</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {leaves.data.map((leave) => (
                                    <tr key={leave.id}>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{leave.applicant_name}</div>
                                            <div className="text-xs capitalize text-slate-500">
                                                {leave.applicant_type} {leave.class_label ? `• ${leave.class_label}` : ''}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-xs">
                                            <div className="font-semibold capitalize">{leave.leave_type} ({leave.days} day{leave.days > 1 ? 's' : ''})</div>
                                            <div className="text-slate-500">{leave.start_date} → {leave.end_date}</div>
                                        </td>
                                        <td className="px-4 py-3 max-w-xs text-xs text-slate-600 dark:text-slate-300">{leave.reason}</td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                leave.status === 'approved'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : leave.status === 'rejected'
                                                      ? 'bg-rose-50 text-rose-700'
                                                      : 'bg-amber-50 text-amber-800'
                                            }`}>
                                                {leave.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                            {leave.status === 'pending' && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => decide(leave.id, 'approved')}
                                                        className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                                    >
                                                        Approve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => decide(leave.id, 'rejected')}
                                                        className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                                                    >
                                                        Reject
                                                    </button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {leaves.data.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-10 text-center text-sm text-slate-500">
                                            No leave requests found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={leaves.links} from={leaves.from} to={leaves.to} total={leaves.total} />
                </section>
            </div>
        </DashboardLayout>
    );
}
