import React, { useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    teacher: {
        id: number;
        institution_name: string | null;
        name_en: string;
        name_bn: string;
        photo_url?: string | null;
        designation: string;
        shift: string;
        gender: string;
        father_name: string | null;
        mother_name: string | null;
        date_of_birth: string | null;
        religion: string | null;
        mobile: string | null;
        email: string | null;
        address_present: string | null;
        address_permanent: string | null;
        nid_number: string | null;
        biometric_id: string | null;
        mpo_index_no: string | null;
        ntrca_reg_no: string | null;
        pds_id: string | null;
        qualification: string | null;
        subject_specialization: string | null;
        joining_date: string | null;
        is_active: boolean;
    };
    sidebar: SidebarConfig;
}

function initial(name: string): string {
    return (name || 'T').charAt(0).toUpperCase();
}

export default function TeachersShow({ teacher, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const page = usePage<any>();
    const flash = page.props.flash?.message ?? null;

    function destroy() {
        if (confirm('Are you sure you want to delete this teacher?')) {
            router.delete(`/admin/teachers/${teacher.id}`);
        }
    }

    return (
        <DashboardLayout>
            <Head title={teacher.name_en} />

            <div className="space-y-6">
                <header className="flex items-center gap-4">
                    <Link
                        href="/admin/teachers"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                        <AppIcon name="arrow-left" className="h-5 w-5" />
                    </Link>
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            Management
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {teacher.name_en}
                        </h1>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash}
                    </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col items-center gap-4 border-b border-slate-200 p-6 sm:flex-row dark:border-slate-800">
                        {teacher.photo_url ? (
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-slate-200 dark:ring-slate-700">
                                <img
                                    src={teacher.photo_url}
                                    alt={teacher.name_en}
                                    className="h-full w-full object-cover"
                                />
                            </div>
                        ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-accent-100 text-2xl font-bold text-accent-700 dark:bg-accent-950/40 dark:text-accent-300">
                                {initial(teacher.name_en)}
                            </div>
                        )}
                        <div className="text-center sm:text-left">
                            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                                {teacher.name_en}
                            </h2>
                            {teacher.name_bn && (
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    {teacher.name_bn}
                                </p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    {teacher.designation}
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                                        teacher.is_active
                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            teacher.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                                        }`}
                                    />
                                    {teacher.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 sm:ml-auto">
                            <Link
                                href={`/admin/teachers/${teacher.id}/edit`}
                                className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                            >
                                <AppIcon name="pencil" className="h-4 w-4" />
                                Edit
                            </Link>
                            <button
                                type="button"
                                onClick={destroy}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-rose-950/30"
                            >
                                <AppIcon name="trash" className="h-4 w-4" />
                                Delete
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-6 p-6 md:grid-cols-2">
                        <section className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                Professional Details
                            </h3>
                            <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Institution</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.institution_name || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Qualification</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.qualification || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Subject Specialization</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.subject_specialization || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Shift</dt>
                                    <dd className="font-medium capitalize text-slate-900 dark:text-slate-100">{teacher.shift || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Joining Date</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.joining_date || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">MPO Index / NTRCA / PDS</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                                        {[teacher.mpo_index_no, teacher.ntrca_reg_no, teacher.pds_id].filter(Boolean).join(' / ') || '—'}
                                    </dd>
                                </div>
                            </dl>
                        </section>

                        <section className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                                Personal & Contact
                            </h3>
                            <dl className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Gender</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.gender || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Mobile</dt>
                                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">{teacher.mobile || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.email || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Date of Birth</dt>
                                    <dd className="font-medium text-slate-900 dark:text-slate-100">{teacher.date_of_birth || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">NID Number</dt>
                                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">{teacher.nid_number || '—'}</dd>
                                </div>
                                <div className="flex justify-between gap-4 py-2">
                                    <dt className="text-slate-500 dark:text-slate-400">Present Address</dt>
                                    <dd className="text-right font-medium text-slate-900 dark:text-slate-100">{teacher.address_present || '—'}</dd>
                                </div>
                            </dl>
                        </section>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
