import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface HolidayRow {
    id: number;
    title_en: string;
    title_bn: string | null;
    start_date: string | null;
    end_date: string | null;
    holiday_type: string;
    description: string | null;
}

interface Props {
    holidays: {
        data: HolidayRow[];
        from?: number | null;
        to?: number | null;
        total?: number;
        links?: PaginationLink[];
    };
    sidebar: SidebarConfig;
}

export default function HolidaysIndex({ holidays, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const flash = (usePage().props as { flash?: { message?: string } }).flash?.message;

    const form = useForm({
        title_en: '',
        title_bn: '',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        holiday_type: 'government',
        description: '',
    });

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/admin/holidays', {
            preserveScroll: true,
            onSuccess: () => form.reset('title_en', 'title_bn', 'description'),
        });
    }

    return (
        <DashboardLayout>
            <Head title="Bangladesh Academic Holiday Calendar" />

            <div className="space-y-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Academic Calendar</p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            School Holidays (সরকারি ও প্রাতিষ্ঠানিক ছুটির তালিকা)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Fridays &amp; Saturdays are treated as weekly off days in Bangladesh; add Eid, Puja &amp; national holidays here.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post('/admin/holidays/seed-bd', {}, { preserveScroll: true })}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                        + Seed BD National Holidays
                    </button>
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
                        <h2 className="text-sm font-bold uppercase text-slate-900 dark:text-slate-100">Add Holiday</h2>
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
                            <label className="block text-xs font-medium text-slate-500">শিরোনাম (বাংলা)</label>
                            <input
                                type="text"
                                value={form.data.title_bn}
                                onChange={(e) => form.setData('title_bn', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Start Date</label>
                                <input
                                    type="date"
                                    required
                                    value={form.data.start_date}
                                    onChange={(e) => form.setData('start_date', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">End Date</label>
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
                            <label className="block text-xs font-medium text-slate-500">Type</label>
                            <select
                                value={form.data.holiday_type}
                                onChange={(e) => form.setData('holiday_type', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="government">Government / National</option>
                                <option value="religious">Religious (Eid / Puja / etc.)</option>
                                <option value="vacation">Summer / Winter Vacation</option>
                                <option value="institutional">Institutional</option>
                            </select>
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                        >
                            Save Holiday
                        </button>
                    </form>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                    <tr>
                                        <th className="px-4 py-3">Holiday Title</th>
                                        <th className="px-4 py-3">Date(s)</th>
                                        <th className="px-4 py-3">Category</th>
                                        <th className="px-4 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {holidays.data.map((h) => (
                                        <tr key={h.id}>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold">{h.title_en}</div>
                                                {h.title_bn && <div className="text-xs text-slate-500">{h.title_bn}</div>}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs">
                                                {h.start_date === h.end_date ? h.start_date : `${h.start_date} – ${h.end_date}`}
                                            </td>
                                            <td className="px-4 py-3 text-xs capitalize">{h.holiday_type}</td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => router.delete(`/admin/holidays/${h.id}`, { preserveScroll: true })}
                                                    className="text-xs font-medium text-rose-600 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {holidays.data.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-500">
                                                No holidays added yet. Click &ldquo;Seed BD National Holidays&rdquo; to populate standard days.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination links={holidays.links} from={holidays.from} to={holidays.to} total={holidays.total} />
                    </section>
                </div>
            </div>
        </DashboardLayout>
    );
}
