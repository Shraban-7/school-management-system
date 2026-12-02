import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import UserIdentity from '@/components/UserIdentity';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

interface TeacherRow {
    id: number;
    name_en: string;
    name_bn: string;
    designation: string;
    qualification: string;
    subject_specialization: string;
    mobile: string;
    email: string;
    gender: string;
    photo?: string | null;
    photo_url?: string | null;
    is_active: boolean;
    institution_name: string;
    joining_date: string | null;
    created_at: string | null;
}

interface Props {
    teachers: {
        data: TeacherRow[];
        from: number;
        to: number;
        total: number;
        links?: PaginationLink[];
        last_page: number;
        current_page: number;
    };
    sidebar: SidebarConfig;
}

export default function TeachersIndex({ teachers, sidebar }: Props) {
    const { t, bi, isBangla, formatNumber } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const page = usePage<any>();
    const [search, setSearch] = useState('');
    const flash = page.props.flash?.message ?? null;

    const filtered = !search
        ? teachers.data
        : teachers.data.filter(
              (t) =>
                  t.name_en?.toLowerCase().includes(search.toLowerCase()) ||
                  t.name_bn?.toLowerCase().includes(search.toLowerCase()) ||
                  t.email?.toLowerCase().includes(search.toLowerCase()) ||
                  t.mobile?.includes(search),
          );

    function destroy(id: number) {
        if (confirm(isBangla ? 'আপনি কি নিশ্চিত যে আপনি এই শিক্ষকের তথ্য মুছে ফেলতে চান?' : 'Are you sure you want to delete this teacher?')) {
            router.delete(`/admin/teachers/${id}`);
        }
    }

    return (
        <DashboardLayout>
            <Head title={t('teachers.title', undefined, 'Teachers')} />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {isBangla ? 'ব্যবস্থাপনা' : 'Management'}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {t('teachers.title', undefined, 'Teachers')}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {isBangla ? 'প্রতিষ্ঠানের সকল শিক্ষক ও কর্মচারীদের তথ্য পরিচালনা করুন।' : 'Manage all teachers in the system.'}
                        </p>
                    </div>
                    <Link
                        href="/admin/teachers/create"
                        className="inline-flex items-center gap-1.5 self-start rounded-md bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 sm:self-auto"
                    >
                        <AppIcon name="plus" className="h-4 w-4" />
                        {t('teachers.add_teacher', undefined, 'Add teacher')}
                    </Link>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash}
                    </div>
                )}

                <section className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                        <label className="relative flex flex-1 items-center sm:max-w-xs">
                            <AppIcon
                                name="search"
                                className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
                            />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                type="search"
                                placeholder={isBangla ? 'নাম, ইমেইল বা মোবাইল নম্বর দিয়ে খুঁজুন…' : 'Search by name, email or mobile…'}
                                className="h-9 w-full rounded-md border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
                            />
                        </label>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            {isBangla ? `${formatNumber(filtered.length)} / ${formatNumber(teachers.total)} শিক্ষক` : `${filtered.length} of ${teachers.total} teachers`}
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-slate-950/40 dark:text-slate-400">
                                <tr>
                                    <th className="px-4 py-3">{t('teachers.teacher_name', undefined, 'Name')}</th>
                                    <th className="px-4 py-3">{t('teachers.designation', undefined, 'Designation')}</th>
                                    <th className="px-4 py-3">{t('teachers.subject', undefined, 'Subject')}</th>
                                    <th className="px-4 py-3">{t('teachers.mobile', undefined, 'Mobile')}</th>
                                    <th className="px-4 py-3">{t('teachers.institution', undefined, 'Institution')}</th>
                                    <th className="px-4 py-3">{t('teachers.status', undefined, 'Status')}</th>
                                    <th className="px-4 py-3 text-right">{t('common.actions', undefined, 'Actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {filtered.map((teacher) => (
                                    <tr
                                        key={teacher.id}
                                        className="text-slate-700 hover:bg-slate-50/60 dark:text-slate-200 dark:hover:bg-slate-800/40"
                                    >
                                        <td className="px-4 py-3">
                                            <UserIdentity
                                                name={bi(teacher.name_en, teacher.name_bn)}
                                                secondaryName={isBangla ? teacher.name_en : teacher.name_bn}
                                                photoUrl={teacher.photo_url || teacher.photo}
                                                href={`/admin/teachers/${teacher.id}`}
                                            />
                                        </td>
                                        <td className="px-4 py-3">{teacher.designation}</td>
                                        <td className="px-4 py-3">
                                            {teacher.subject_specialization}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            {teacher.mobile ? (isBangla ? formatNumber(teacher.mobile) : teacher.mobile) : '—'}
                                        </td>
                                        <td className="px-4 py-3">{teacher.institution_name}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                                                    teacher.is_active
                                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                                }`}
                                            >
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${
                                                        teacher.is_active
                                                            ? 'bg-emerald-500'
                                                            : 'bg-slate-400'
                                                    }`}
                                                />
                                                {teacher.is_active ? t('common.active', undefined, 'Active') : t('common.inactive', undefined, 'Inactive')}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <Link
                                                    href={`/admin/teachers/${teacher.id}`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                                    aria-label={t('common.view', undefined, 'View teacher')}
                                                    title={t('common.view', undefined, 'View teacher')}
                                                >
                                                    <AppIcon name="eye" className="h-4 w-4" />
                                                </Link>
                                                <Link
                                                    href={`/admin/teachers/${teacher.id}/edit`}
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                                    aria-label={t('common.edit', undefined, 'Edit teacher')}
                                                    title={t('common.edit', undefined, 'Edit teacher')}
                                                >
                                                    <AppIcon name="pencil" className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                                                    aria-label={t('common.delete', undefined, 'Delete teacher')}
                                                    title={t('common.delete', undefined, 'Delete teacher')}
                                                    onClick={() => destroy(teacher.id)}
                                                >
                                                    <AppIcon name="trash" className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                        >
                                            {isBangla ? 'কোনো শিক্ষক পাওয়া যায়নি।' : 'No teachers found.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <Pagination links={teachers.links} from={teachers.from} to={teachers.to} total={teachers.total} />
                </section>
            </div>
        </DashboardLayout>
    );
}
