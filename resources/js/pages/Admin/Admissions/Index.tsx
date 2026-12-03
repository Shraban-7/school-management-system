import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import UserIdentity from '@/components/UserIdentity';
import { Pagination, type PaginationLink } from '@/components/Pagination';
import {
    AdmissionFormSheet,
    type AdmissionApplicationData,
    type AdmissionSchoolInfo,
} from '@/components/AdmissionFormSheet';
import { SchoolLogoGraphic } from '@/components/DocumentBranding';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

interface SessionOption {
    id: number;
    name: string;
    is_active: boolean;
}

interface ClassOption {
    id: number;
    class_level: string;
    section_name: string;
    version: string;
    label: string;
}

interface AdmissionFeeItem {
    id: number;
    name: string;
    class_label: string;
    amount: number;
}

interface Props {
    applications: {
        data: AdmissionApplicationData[];
        from: number;
        to: number;
        total: number;
        links?: PaginationLink[];
    };
    filters: {
        status: string;
        search: string;
    };
    stats: {
        total: number;
        pending: number;
        under_review: number;
        approved: number;
        enrolled: number;
        rejected: number;
        fee_paid_count: number;
    };
    school: AdmissionSchoolInfo;
    sessions: SessionOption[];
    classes: ClassOption[];
    admissionFees: AdmissionFeeItem[];
    documentChecklist: Record<string, string>;
    sidebar: SidebarConfig;
}

const STATUS_BADGE: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
    under_review: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
    approved: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
    enrolled: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300',
    rejected: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
};

export default function AdmissionsIndex({
    applications,
    filters,
    stats,
    school,
    sessions,
    classes,
    admissionFees,
    documentChecklist,
    sidebar,
}: Props) {
    const { isBangla, bi, formatNumber } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const statusLabel = (status: string): string => {
        if (!isBangla) return status.replace('_', ' ');
        switch (status) {
            case 'pending':
                return 'অপেক্ষমাণ';
            case 'under_review':
                return 'পর্যালোচনাধীন';
            case 'approved':
                return 'অনুমোদিত';
            case 'enrolled':
                return 'ভর্তি সম্পন্ন';
            case 'rejected':
                return 'বাতিল';
            default:
                return status;
        }
    };

    const page = usePage<any>();
    const flashMessage = page.props.flash?.message ?? null;
    const flashError = page.props.flash?.error ?? null;

    const [activeTab, setActiveTab] = useState<'applications' | 'circular'>('applications');
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');

    const activeSessionId = sessions.find((s) => s.is_active)?.id ?? sessions[0]?.id ?? null;

    // Live preview modal state
    const [previewMode, setPreviewMode] = useState<'filled' | 'blank' | 'circular' | null>(null);
    const [previewApp, setPreviewApp] = useState<AdmissionApplicationData | null>(null);

    // Enroll modal state
    const [enrollTarget, setEnrollTarget] = useState<AdmissionApplicationData | null>(null);
    const [enrollForm, setEnrollForm] = useState({
        session_id: activeSessionId ? String(activeSessionId) : '',
        class_id: classes[0] ? String(classes[0].id) : '',
        roll_number: '',
    });
    const [enrollErrors, setEnrollErrors] = useState<Record<string, string>>({});

    // Circular settings state
    const [circularForm, setCircularForm] = useState({
        admission_info: school.admission_info ?? '',
        admission_guidelines: school.admission_guidelines ?? '',
    });
    const [savingCircular, setSavingCircular] = useState(false);

    function applyFilter(nextStatus: string, nextSearch: string) {
        router.get(
            '/admin/admissions',
            {
                status: nextStatus === 'all' ? undefined : nextStatus,
                search: nextSearch.trim() || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function destroyApplication(app: AdmissionApplicationData) {
        if (confirm(`Delete admission application ${app.application_no} (${app.applicant_name_en})?`)) {
            router.delete(`/admin/admissions/${app.id}`);
        }
    }

    function openEnroll(app: AdmissionApplicationData) {
        setEnrollTarget(app);
        setEnrollForm({
            session_id: app.session_id
                ? String(app.session_id)
                : activeSessionId
                  ? String(activeSessionId)
                  : '',
            class_id: app.class_id
                ? String(app.class_id)
                : classes[0]
                  ? String(classes[0].id)
                  : '',
            roll_number: '',
        });
        setEnrollErrors({});
    }

    function submitEnroll(e: React.FormEvent) {
        e.preventDefault();
        if (!enrollTarget) return;

        router.post(
            `/admin/admissions/${enrollTarget.id}/enroll`,
            {
                session_id: Number(enrollForm.session_id),
                class_id: Number(enrollForm.class_id),
                roll_number: enrollForm.roll_number,
            },
            {
                onError: (err) => setEnrollErrors(err),
                onSuccess: () => {
                    setEnrollTarget(null);
                    setEnrollErrors({});
                },
            },
        );
    }

    function submitCircular(e: React.FormEvent) {
        e.preventDefault();
        setSavingCircular(true);
        router.put('/admin/admissions/settings', circularForm, {
            onFinish: () => setSavingCircular(false),
        });
    }

    const inputClass =
        'mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

    return (
        <DashboardLayout>
            <Head title={isBangla ? 'ভর্তি ব্যবস্থাপনা' : 'Admissions Management'} />

            <div className="space-y-6">
                {/* Header */}
                <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {isBangla ? 'ভর্তি ও নিবন্ধন' : 'Enrollment & Intake'}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {isBangla ? 'ভর্তি ব্যবস্থাপনা' : 'Admissions Management'}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {isBangla
                                ? 'শিক্ষার্থীদের ভর্তির আবেদন পরিচালনা, ভর্তি ফর্ম প্রিভিউ ও পিডিএফ ডাউনলোড, ভর্তি বিজ্ঞপ্তি প্রকাশ এবং অনুমোদিত শিক্ষার্থীদের ভর্তি সম্পন্ন করুন।'
                                : 'Manage student admission applications, preview & download printable forms, publish circulars, and enroll approved students.'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setPreviewApp(null);
                                setPreviewMode('blank');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <AppIcon name="eye" className="h-4 w-4" />
                            {isBangla ? 'খালি ফর্ম প্রিভিউ' : 'Preview Blank Form'}
                        </button>
                        <a
                            href="/admin/admissions/blank-form/pdf"
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <AppIcon name="download" className="h-4 w-4" />
                            {isBangla ? 'খালি ফর্ম পিডিএফ' : 'Blank Form PDF'}
                        </a>
                        <a
                            href="/admin/admissions/circular/pdf"
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <AppIcon name="download" className="h-4 w-4" />
                            {isBangla ? 'বিজ্ঞপ্তি পিডিএফ' : 'Circular PDF'}
                        </a>
                        <Link
                            href="/admin/admissions/create"
                            className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-700 sm:text-sm"
                        >
                            <AppIcon name="plus" className="h-4 w-4" />
                            {isBangla ? 'নতুন আবেদন' : 'New Application'}
                        </Link>
                    </div>
                </header>

                {flashMessage && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flashMessage}
                    </div>
                )}
                {flashError && (
                    <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                        {flashError}
                    </div>
                )}

                {/* KPI Stats */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {[
                        { label: isBangla ? 'মোট আবেদন' : 'Total Applications', value: stats.total, tone: 'text-slate-900 dark:text-white' },
                        { label: isBangla ? 'অপেক্ষমাণ' : 'Pending Review', value: stats.pending + stats.under_review, tone: 'text-amber-600 dark:text-amber-400' },
                        { label: isBangla ? 'অনুমোদিত' : 'Approved', value: stats.approved, tone: 'text-emerald-600 dark:text-emerald-400' },
                        { label: isBangla ? 'ভর্তি সম্পন্ন' : 'Enrolled', value: stats.enrolled, tone: 'text-indigo-600 dark:text-indigo-400' },
                        { label: isBangla ? 'ফি পরিশোধিত' : 'Fee Paid', value: stats.fee_paid_count, tone: 'text-sky-600 dark:text-sky-400' },
                    ].map((card) => (
                        <div
                            key={card.label}
                            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {card.label}
                            </div>
                            <div className={`mt-1 text-2xl font-bold ${card.tone}`}>
                                {isBangla ? formatNumber(card.value) : card.value}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setActiveTab('applications')}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'applications'
                                ? 'bg-accent-600 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                    >
                        {isBangla ? `আবেদনসমূহ (${formatNumber(stats.total)})` : `Applications (${stats.total})`}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('circular')}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'circular'
                                ? 'bg-accent-600 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                        }`}
                    >
                        {isBangla ? 'ভর্তি বিজ্ঞপ্তি, নির্দেশিকা ও ডাউনলোড ফর্ম' : 'Circular, Guidelines & Downloadable Forms'}
                    </button>
                </div>

                {/* TAB 1: APPLICATIONS */}
                {activeTab === 'applications' && (
                    <section className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                            <div className="flex flex-1 flex-wrap items-center gap-2">
                                <div className="relative flex-1 sm:max-w-xs">
                                    <AppIcon
                                        name="search"
                                        className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                                    />
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') applyFilter(statusFilter, search);
                                        }}
                                        placeholder={isBangla ? 'আবেদন নম্বর, নাম, মোবাইল বা শ্রেণি দিয়ে খুঁজুন…' : 'Search app no, name, phone, class…'}
                                        className="h-9 w-full rounded-md border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                    />
                                </div>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => {
                                        setStatusFilter(e.target.value);
                                        applyFilter(e.target.value, search);
                                    }}
                                    className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                >
                                    <option value="all">{isBangla ? 'সকল অবস্থা' : 'All Statuses'}</option>
                                    <option value="pending">{isBangla ? 'অপেক্ষমাণ' : 'Pending'}</option>
                                    <option value="under_review">{isBangla ? 'পর্যালোচনাধীন' : 'Under Review'}</option>
                                    <option value="approved">{isBangla ? 'অনুমোদিত' : 'Approved'}</option>
                                    <option value="enrolled">{isBangla ? 'ভর্তি সম্পন্ন' : 'Enrolled'}</option>
                                    <option value="rejected">{isBangla ? 'বাতিল' : 'Rejected'}</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={() => applyFilter(statusFilter, search)}
                                    className="h-9 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
                                >
                                    {isBangla ? 'ফিল্টার' : 'Filter'}
                                </button>
                            </div>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                                {isBangla
                                    ? `${formatNumber(applications.data.length)} / ${formatNumber(applications.total)} আবেদন`
                                    : `Showing ${applications.data.length} of ${applications.total}`}
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                                <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-slate-950/40 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">{isBangla ? 'আবেদনকারী' : 'Applicant'}</th>
                                        <th className="px-4 py-3">{isBangla ? 'আবেদন নম্বর' : 'App No'}</th>
                                        <th className="px-4 py-3">{isBangla ? 'শ্রেণি ও শিফট' : 'Class & Shift'}</th>
                                        <th className="px-4 py-3">{isBangla ? 'অভিভাবকের যোগাযোগ' : 'Guardian Contact'}</th>
                                        <th className="px-4 py-3">{isBangla ? 'ফি / পরীক্ষা' : 'Fee / Test'}</th>
                                        <th className="px-4 py-3">{isBangla ? 'অবস্থা' : 'Status'}</th>
                                        <th className="px-4 py-3 text-right">{isBangla ? 'অ্যাকশন' : 'Actions'}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {applications.data.map((app) => (
                                        <tr
                                            key={app.id}
                                            className="text-slate-700 hover:bg-slate-50/60 dark:text-slate-200 dark:hover:bg-slate-800/40"
                                        >
                                            <td className="px-4 py-3">
                                                <UserIdentity
                                                    name={bi(app.applicant_name_en, app.applicant_name_bn)}
                                                    secondaryName={isBangla ? app.applicant_name_en : app.applicant_name_bn}
                                                    photoUrl={app.photo_url}
                                                    href={
                                                        app.enrolled_student_id
                                                            ? `/admin/students/${app.enrolled_student_id}`
                                                            : null
                                                    }
                                                />
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                {app.application_no}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium">{app.applying_for_class}</div>
                                                <div className="text-xs text-slate-400">
                                                    {[app.version, app.shift, app.group].filter(Boolean).join(' • ')}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div>{app.guardian_name || app.father_name_en || '—'}</div>
                                                <div className="font-mono text-xs text-slate-400">
                                                    {app.guardian_phone || app.father_phone || '—'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div>
                                                    BDT {Number(app.admission_fee_amount ?? 0).toFixed(0)}{' '}
                                                    <span
                                                        className={`ml-1 rounded px-1.5 py-0.5 font-semibold ${
                                                            app.fee_paid
                                                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                                        }`}
                                                    >
                                                        {app.fee_paid
                                                            ? isBangla
                                                                ? 'পরিশোধিত'
                                                                : 'Paid'
                                                            : isBangla
                                                              ? 'অপরিশোধিত'
                                                              : 'Unpaid'}
                                                    </span>
                                                </div>
                                                {app.admission_test_score !== null && app.admission_test_score !== undefined && (
                                                    <div className="mt-0.5 text-slate-400">
                                                        {isBangla ? 'নম্বর' : 'Test Score'}: {isBangla ? formatNumber(app.admission_test_score) : app.admission_test_score}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                                        STATUS_BADGE[app.status] || STATUS_BADGE.pending
                                                    }`}
                                                >
                                                    {statusLabel(app.status)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setPreviewApp(app);
                                                            setPreviewMode('filled');
                                                        }}
                                                        title="Live Preview Form"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800"
                                                    >
                                                        <AppIcon name="eye" className="h-4 w-4" />
                                                    </button>
                                                    <a
                                                        href={`/admin/admissions/${app.id}/pdf`}
                                                        title="Download Application PDF"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800"
                                                    >
                                                        <AppIcon name="download" className="h-4 w-4" />
                                                    </a>
                                                    <Link
                                                        href={`/admin/admissions/${app.id}/print`}
                                                        title="Print Form"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                                                    >
                                                        <AppIcon name="printer" className="h-4 w-4" />
                                                    </Link>
                                                    {!app.enrolled_student_id && app.status !== 'rejected' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openEnroll(app)}
                                                            title="Enroll as Student"
                                                            className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                                                        >
                                                            {isBangla ? 'ভর্তি করুন' : 'Enroll'}
                                                        </button>
                                                    )}
                                                    <Link
                                                        href={`/admin/admissions/${app.id}/edit`}
                                                        title="Edit Application"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                                                    >
                                                        <AppIcon name="pencil" className="h-4 w-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => destroyApplication(app)}
                                                        title="Delete Application"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/30"
                                                    >
                                                        <AppIcon name="trash" className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {applications.data.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                                            >
                                                {isBangla
                                                    ? 'কোনো ভর্তির আবেদন পাওয়া যায়নি। নতুন আবেদন যোগ করতে "নতুন আবেদন" বাটনে ক্লিক করুন।'
                                                    : 'No admission applications found. Click New Application to record one or download the blank admission form.'}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            links={applications.links}
                            from={applications.from}
                            to={applications.to}
                            total={applications.total}
                        />
                    </section>
                )}

                {/* TAB 2: CIRCULAR, GUIDELINES & DOWNLOADABLE FORMS */}
                {activeTab === 'circular' && (
                    <div className="grid gap-6 lg:grid-cols-3">
                        <form
                            onSubmit={submitCircular}
                            className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                    Official Admission Circular &amp; Guidelines
                                </h2>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    These details appear on the downloadable Admission Circular PDF and public admission information.
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Admission Notice, Dates &amp; Seat Availability
                                </label>
                                <textarea
                                    rows={5}
                                    value={circularForm.admission_info}
                                    onChange={(e) =>
                                        setCircularForm((prev) => ({ ...prev, admission_info: e.target.value }))
                                    }
                                    placeholder="e.g. Admissions open for Session 2026 (Classes 1–9). Form distribution: 1 Nov – 30 Nov. Admission Test: 10 Dec..."
                                    className={inputClass}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                    Eligibility Criteria &amp; Admission Guidelines
                                </label>
                                <textarea
                                    rows={6}
                                    value={circularForm.admission_guidelines}
                                    onChange={(e) =>
                                        setCircularForm((prev) => ({ ...prev, admission_guidelines: e.target.value }))
                                    }
                                    placeholder="1. Minimum age requirement...&#10;2. Required birth certificate & previous transcript...&#10;3. Admission test / lottery procedure..."
                                    className={inputClass}
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreviewApp(null);
                                        setPreviewMode('circular');
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                >
                                    <AppIcon name="eye" className="h-4 w-4" />
                                    Preview Circular
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingCircular}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700 disabled:opacity-60"
                                >
                                    {savingCircular ? 'Saving…' : 'Save Circular & Guidelines'}
                                </button>
                            </div>
                        </form>

                        <div className="space-y-5">
                            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    Downloadable Admission Kit
                                </h3>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Branded with {school.name_en} logo, EIIN, and contact details.
                                </p>
                                <div className="mt-4 space-y-2.5">
                                    <a
                                        href="/admin/admissions/blank-form/pdf"
                                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        <span>Blank Admission Form (PDF)</span>
                                        <AppIcon name="download" className="h-4 w-4 text-accent-600" />
                                    </a>
                                    <Link
                                        href="/admin/admissions/blank-form/print"
                                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        <span>Print Blank Admission Form</span>
                                        <AppIcon name="printer" className="h-4 w-4 text-slate-500" />
                                    </Link>
                                    <a
                                        href="/admin/admissions/circular/pdf"
                                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                        <span>Official Admission Circular (PDF)</span>
                                        <AppIcon name="download" className="h-4 w-4 text-emerald-600" />
                                    </a>
                                </div>
                            </section>

                            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    Configured Admission Fees
                                </h3>
                                {admissionFees.length > 0 ? (
                                    <ul className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                                        {admissionFees.map((fee) => (
                                            <li key={fee.id} className="flex items-center justify-between py-2">
                                                <div>
                                                    <div className="font-medium text-slate-800 dark:text-slate-200">
                                                        {fee.name}
                                                    </div>
                                                    <div className="text-slate-400">{fee.class_label}</div>
                                                </div>
                                                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                                                    BDT {fee.amount.toFixed(0)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                        No admission fee structures configured yet. Add them under{' '}
                                        <Link href="/admin/fees/structures" className="font-semibold text-accent-600 underline">
                                            Fee Structures
                                        </Link>
                                        .
                                    </p>
                                )}
                            </section>
                        </div>
                    </div>
                )}
            </div>

            {/* LIVE PREVIEW MODAL */}
            {previewMode && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-xs sm:p-6">
                    <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                {previewMode === 'filled' && previewApp
                                    ? `Admission Form Preview — ${previewApp.application_no}`
                                    : previewMode === 'blank'
                                      ? 'Blank Admission Form Preview'
                                      : 'Official Admission Circular Preview'}
                            </h3>
                            <div className="flex items-center gap-2">
                                <a
                                    href={
                                        previewMode === 'filled' && previewApp
                                            ? `/admin/admissions/${previewApp.id}/pdf`
                                            : previewMode === 'blank'
                                              ? '/admin/admissions/blank-form/pdf'
                                              : '/admin/admissions/circular/pdf'
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                                >
                                    <AppIcon name="download" className="h-3.5 w-3.5" />
                                    Download PDF
                                </a>
                                {previewMode !== 'circular' && (
                                    <Link
                                        href={
                                            previewMode === 'filled' && previewApp
                                                ? `/admin/admissions/${previewApp.id}/print`
                                                : '/admin/admissions/blank-form/print'
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    >
                                        <AppIcon name="printer" className="h-3.5 w-3.5" />
                                        Print View
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreviewMode(null);
                                        setPreviewApp(null);
                                    }}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <AppIcon name="close" className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                            {previewMode === 'circular' ? (
                                <div className="mx-auto max-w-[794px] rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm">
                                    <div className="border-b-2 border-indigo-900 pb-3 text-center">
                                        <div className="mb-2 flex justify-center">
                                            <SchoolLogoGraphic
                                                logoUrl={school.logo_url}
                                                schoolName={school.name_en}
                                                className="h-14 w-14 rounded-lg object-contain"
                                            />
                                        </div>
                                        <h2 className="text-xl font-extrabold text-indigo-950 uppercase">
                                            {school.name_en}
                                        </h2>
                                        <p className="text-xs text-slate-600">
                                            {[
                                                school.eiin_number ? `EIIN: ${school.eiin_number}` : null,
                                                school.board_affiliation ? `Board: ${school.board_affiliation}` : null,
                                                school.address || null,
                                            ]
                                                .filter(Boolean)
                                                .join(' • ')}
                                        </p>
                                    </div>
                                    <div className="mt-4 rounded bg-indigo-900 py-2 text-center text-xs font-bold tracking-widest text-white uppercase">
                                        Official Admission Circular &amp; Guidelines ({new Date().getFullYear()})
                                    </div>
                                    <div className="mt-4 space-y-4 text-xs">
                                        <div>
                                            <div className="mb-1 border-l-4 border-indigo-600 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-950 uppercase">
                                                1. Admission Notice &amp; Key Dates
                                            </div>
                                            <div className="whitespace-pre-line rounded border border-slate-200 bg-slate-50 p-3 text-slate-700">
                                                {circularForm.admission_info ||
                                                    'Admissions are open for the upcoming academic session.'}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="mb-1 border-l-4 border-indigo-600 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-950 uppercase">
                                                2. Eligibility &amp; Guidelines
                                            </div>
                                            <div className="whitespace-pre-line rounded border border-slate-200 bg-slate-50 p-3 text-slate-700">
                                                {circularForm.admission_guidelines ||
                                                    'Candidates must submit accurately filled forms with required documents.'}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="mb-1 border-l-4 border-indigo-600 bg-indigo-50 px-2.5 py-1 font-bold text-indigo-950 uppercase">
                                                3. Required Documents
                                            </div>
                                            <ul className="list-disc space-y-1 pl-5 text-slate-700">
                                                {Object.values(documentChecklist).map((label) => (
                                                    <li key={label}>{label}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <AdmissionFormSheet
                                    mode={previewMode}
                                    application={previewApp}
                                    school={school}
                                    documentChecklist={documentChecklist}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ENROLL AS STUDENT MODAL */}
            {enrollTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
                    <form
                        onSubmit={submitEnroll}
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900"
                    >
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            Enroll Applicant as Student
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Converts <strong>{enrollTarget.applicant_name_en}</strong> ({enrollTarget.application_no}) into an active Student record with their photo and parent details.
                        </p>

                        <div className="mt-4 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                    Academic Session <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    required
                                    value={enrollForm.session_id}
                                    onChange={(e) => setEnrollForm({ ...enrollForm, session_id: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="">Select session</option>
                                    {sessions.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                                {enrollErrors.session_id && <p className="mt-1 text-xs text-rose-500">{enrollErrors.session_id}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                    Class &amp; Section <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    required
                                    value={enrollForm.class_id}
                                    onChange={(e) => setEnrollForm({ ...enrollForm, class_id: e.target.value })}
                                    className={inputClass}
                                >
                                    <option value="">Select class &amp; section</option>
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                                {enrollErrors.class_id && <p className="mt-1 text-xs text-rose-500">{enrollErrors.class_id}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                    Assigned Roll Number <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    required
                                    value={enrollForm.roll_number}
                                    onChange={(e) => setEnrollForm({ ...enrollForm, roll_number: e.target.value })}
                                    placeholder="e.g. 1"
                                    className={inputClass}
                                />
                                {enrollErrors.roll_number && <p className="mt-1 text-xs text-rose-500">{enrollErrors.roll_number}</p>}
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setEnrollTarget(null)}
                                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                                Confirm &amp; Enroll
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </DashboardLayout>
    );
}
