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

const emptyForm = (defaultSessionId?: number | null) => ({
    session_id: defaultSessionId ? String(defaultSessionId) : '',
    class_id: '',
    applicant_name_en: '',
    applicant_name_bn: '',
    date_of_birth: '',
    gender: 'Male',
    blood_group: '',
    religion: 'Islam',
    nationality: 'Bangladeshi',
    birth_certificate_number: '',
    applying_for_class: 'Class 6',
    version: 'Bangla',
    shift: 'Morning',
    group: '',
    father_name_en: '',
    father_name_bn: '',
    father_nid: '',
    father_phone: '',
    father_occupation: '',
    mother_name_en: '',
    mother_name_bn: '',
    mother_nid: '',
    mother_phone: '',
    mother_occupation: '',
    guardian_name: '',
    guardian_relation: 'Father',
    guardian_phone: '',
    guardian_address: '',
    present_address: '',
    permanent_address: '',
    previous_school: '',
    previous_class: '',
    previous_gpa: '',
    tc_number: '',
    submitted_documents: [] as string[],
    admission_fee_amount: '500',
    fee_paid: false,
    payment_reference: '',
    admission_test_date: '',
    admission_test_score: '',
    status: 'pending',
    remarks: '',
});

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

    // Create / Edit modal state
    const activeSessionId = sessions.find((s) => s.is_active)?.id ?? sessions[0]?.id ?? null;
    const [formOpen, setFormOpen] = useState(false);
    const [editingApp, setEditingApp] = useState<AdmissionApplicationData | null>(null);
    const [form, setForm] = useState(() => emptyForm(activeSessionId));
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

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

    function openCreate() {
        setEditingApp(null);
        setForm(emptyForm(activeSessionId));
        setPhotoFile(null);
        setPhotoPreview(null);
        setRemovePhoto(false);
        setErrors({});
        setFormOpen(true);
    }

    function openEdit(app: AdmissionApplicationData) {
        setEditingApp(app);
        setForm({
            session_id: app.session_id ? String(app.session_id) : '',
            class_id: app.class_id ? String(app.class_id) : '',
            applicant_name_en: app.applicant_name_en ?? '',
            applicant_name_bn: app.applicant_name_bn ?? '',
            date_of_birth: app.date_of_birth ?? '',
            gender: app.gender || 'Male',
            blood_group: app.blood_group ?? '',
            religion: app.religion ?? '',
            nationality: app.nationality ?? 'Bangladeshi',
            birth_certificate_number: app.birth_certificate_number ?? '',
            applying_for_class: app.applying_for_class ?? 'Class 6',
            version: app.version ?? 'Bangla',
            shift: app.shift ?? 'Morning',
            group: app.group ?? '',
            father_name_en: app.father_name_en ?? '',
            father_name_bn: app.father_name_bn ?? '',
            father_nid: app.father_nid ?? '',
            father_phone: app.father_phone ?? '',
            father_occupation: app.father_occupation ?? '',
            mother_name_en: app.mother_name_en ?? '',
            mother_name_bn: app.mother_name_bn ?? '',
            mother_nid: app.mother_nid ?? '',
            mother_phone: app.mother_phone ?? '',
            mother_occupation: app.mother_occupation ?? '',
            guardian_name: app.guardian_name ?? '',
            guardian_relation: app.guardian_relation ?? '',
            guardian_phone: app.guardian_phone ?? '',
            guardian_address: app.guardian_address ?? '',
            present_address: app.present_address ?? '',
            permanent_address: app.permanent_address ?? '',
            previous_school: app.previous_school ?? '',
            previous_class: app.previous_class ?? '',
            previous_gpa: app.previous_gpa !== null && app.previous_gpa !== undefined ? String(app.previous_gpa) : '',
            tc_number: app.tc_number ?? '',
            submitted_documents: app.submitted_documents ?? [],
            admission_fee_amount: String(app.admission_fee_amount ?? 0),
            fee_paid: !!app.fee_paid,
            payment_reference: app.payment_reference ?? '',
            admission_test_date: app.admission_test_date ?? '',
            admission_test_score:
                app.admission_test_score !== null && app.admission_test_score !== undefined
                    ? String(app.admission_test_score)
                    : '',
            status: app.status || 'pending',
            remarks: app.remarks ?? '',
        });
        setPhotoFile(null);
        setPhotoPreview(null);
        setRemovePhoto(false);
        setErrors({});
        setFormOpen(true);
    }

    function toggleDocument(key: string) {
        setForm((prev) => {
            const exists = prev.submitted_documents.includes(key);
            return {
                ...prev,
                submitted_documents: exists
                    ? prev.submitted_documents.filter((item) => item !== key)
                    : [...prev.submitted_documents, key],
            };
        });
    }

    function submitApplication(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);

        const payload: Record<string, any> = {
            ...form,
            session_id: form.session_id ? Number(form.session_id) : null,
            class_id: form.class_id ? Number(form.class_id) : null,
            previous_gpa: form.previous_gpa ? Number(form.previous_gpa) : null,
            admission_fee_amount: form.admission_fee_amount ? Number(form.admission_fee_amount) : 0,
            admission_test_score: form.admission_test_score ? Number(form.admission_test_score) : null,
            fee_paid: form.fee_paid ? 1 : 0,
            photo: photoFile,
            remove_photo: removePhoto ? 1 : 0,
        };

        if (editingApp) {
            payload._method = 'put';
        }

        const url = editingApp ? `/admin/admissions/${editingApp.id}` : '/admin/admissions';

        router.post(url, payload, {
            forceFormData: true,
            onError: (err) => {
                setErrors(err);
                setSaving(false);
            },
            onSuccess: () => {
                setSaving(false);
                setFormOpen(false);
                setEditingApp(null);
                setErrors({});
            },
        });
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
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-accent-700 sm:text-sm"
                        >
                            <AppIcon name="plus" className="h-4 w-4" />
                            {isBangla ? 'নতুন আবেদন' : 'New Application'}
                        </button>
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
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(app)}
                                                        title="Edit Application"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                                                    >
                                                        <AppIcon name="pencil" className="h-4 w-4" />
                                                    </button>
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

            {/* CREATE / EDIT APPLICATION MODAL */}
            {formOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-xs sm:p-6">
                    <form
                        onSubmit={submitApplication}
                        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                {editingApp
                                    ? `Edit Application (${editingApp.application_no})`
                                    : 'New Student Admission Application'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <AppIcon name="close" className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex-1 space-y-6 overflow-y-auto p-5">
                            {/* Optional Photo */}
                            <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/50">
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                    {photoPreview ? (
                                        <img src={photoPreview} alt="Preview" className="h-full w-full object-cover" />
                                    ) : editingApp?.photo_url && !removePhoto ? (
                                        <img src={editingApp.photo_url} alt={editingApp.applicant_name_en} className="h-full w-full object-cover" />
                                    ) : (
                                        <span className="text-xs text-slate-400">No Photo</span>
                                    )}
                                </div>
                                <div className="flex-1 space-y-1">
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                        Applicant Photo <span className="text-xs font-normal text-slate-400">(Optional)</span>
                                    </label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0] ?? null;
                                                setPhotoFile(f);
                                                if (f) {
                                                    setPhotoPreview(URL.createObjectURL(f));
                                                    setRemovePhoto(false);
                                                } else {
                                                    setPhotoPreview(null);
                                                }
                                            }}
                                            className="block w-full max-w-xs text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-accent-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-accent-700"
                                        />
                                        {editingApp?.photo_url && !removePhoto && !photoPreview && (
                                            <button
                                                type="button"
                                                onClick={() => setRemovePhoto(true)}
                                                className="rounded border border-rose-200 px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                            >
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                    {errors.photo && <p className="text-xs text-rose-500">{errors.photo}</p>}
                                </div>
                            </div>

                            {/* Applicant & Academic */}
                            <div>
                                <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                                    1. Applicant &amp; Academic Details
                                </h4>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Applicant Name (EN) <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            required
                                            value={form.applicant_name_en}
                                            onChange={(e) => setForm({ ...form, applicant_name_en: e.target.value })}
                                            className={inputClass}
                                        />
                                        {errors.applicant_name_en && <p className="mt-1 text-xs text-rose-500">{errors.applicant_name_en}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Applicant Name (BN)
                                        </label>
                                        <input
                                            value={form.applicant_name_bn}
                                            onChange={(e) => setForm({ ...form, applicant_name_bn: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Applying For Class <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            required
                                            value={form.applying_for_class}
                                            onChange={(e) => setForm({ ...form, applying_for_class: e.target.value })}
                                            placeholder="e.g. Class 6"
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Academic Session
                                        </label>
                                        <select
                                            value={form.session_id}
                                            onChange={(e) => setForm({ ...form, session_id: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="">Select session</option>
                                            {sessions.map((s) => (
                                                <option key={s.id} value={s.id}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Target Section (Optional)
                                        </label>
                                        <select
                                            value={form.class_id}
                                            onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="">Unassigned</option>
                                            {classes.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Gender <span className="text-rose-500">*</span>
                                        </label>
                                        <select
                                            value={form.gender}
                                            onChange={(e) => setForm({ ...form, gender: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Date of Birth
                                        </label>
                                        <input
                                            type="date"
                                            value={form.date_of_birth}
                                            onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Blood Group
                                        </label>
                                        <select
                                            value={form.blood_group}
                                            onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="">Select</option>
                                            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                                                <option key={bg} value={bg}>
                                                    {bg}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Birth Reg. No (17-digit)
                                        </label>
                                        <input
                                            value={form.birth_certificate_number}
                                            onChange={(e) =>
                                                setForm({ ...form, birth_certificate_number: e.target.value })
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Version
                                        </label>
                                        <select
                                            value={form.version}
                                            onChange={(e) => setForm({ ...form, version: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="Bangla">Bangla</option>
                                            <option value="English">English</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Shift
                                        </label>
                                        <select
                                            value={form.shift}
                                            onChange={(e) => setForm({ ...form, shift: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="Morning">Morning</option>
                                            <option value="Day">Day</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Group (Class 9–12)
                                        </label>
                                        <select
                                            value={form.group}
                                            onChange={(e) => setForm({ ...form, group: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="">General</option>
                                            <option value="Science">Science</option>
                                            <option value="Humanities">Humanities</option>
                                            <option value="Business Studies">Business Studies</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Parents & Guardian */}
                            <div>
                                <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                                    2. Parents &amp; Guardian Information
                                </h4>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Father's Name
                                        </label>
                                        <input
                                            value={form.father_name_en}
                                            onChange={(e) => setForm({ ...form, father_name_en: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Father's Phone
                                        </label>
                                        <input
                                            value={form.father_phone}
                                            onChange={(e) => setForm({ ...form, father_phone: e.target.value })}
                                            placeholder="017XXXXXXXX"
                                            className={inputClass}
                                        />
                                        {errors.father_phone && <p className="mt-1 text-xs text-rose-500">{errors.father_phone}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Father's NID
                                        </label>
                                        <input
                                            value={form.father_nid}
                                            onChange={(e) => setForm({ ...form, father_nid: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Mother's Name
                                        </label>
                                        <input
                                            value={form.mother_name_en}
                                            onChange={(e) => setForm({ ...form, mother_name_en: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Mother's Phone
                                        </label>
                                        <input
                                            value={form.mother_phone}
                                            onChange={(e) => setForm({ ...form, mother_phone: e.target.value })}
                                            placeholder="017XXXXXXXX"
                                            className={inputClass}
                                        />
                                        {errors.mother_phone && <p className="mt-1 text-xs text-rose-500">{errors.mother_phone}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Guardian Name
                                        </label>
                                        <input
                                            value={form.guardian_name}
                                            onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Guardian Phone
                                        </label>
                                        <input
                                            value={form.guardian_phone}
                                            onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
                                            placeholder="017XXXXXXXX"
                                            className={inputClass}
                                        />
                                        {errors.guardian_phone && <p className="mt-1 text-xs text-rose-500">{errors.guardian_phone}</p>}
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Present Address
                                        </label>
                                        <input
                                            value={form.present_address}
                                            onChange={(e) => setForm({ ...form, present_address: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Previous Academic & Documents */}
                            <div>
                                <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                                    3. Previous School &amp; Document Checklist
                                </h4>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Previous School
                                        </label>
                                        <input
                                            value={form.previous_school}
                                            onChange={(e) => setForm({ ...form, previous_school: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Previous GPA
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            max="5"
                                            value={form.previous_gpa}
                                            onChange={(e) => setForm({ ...form, previous_gpa: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            TC Number
                                        </label>
                                        <input
                                            value={form.tc_number}
                                            onChange={(e) => setForm({ ...form, tc_number: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div className="mt-3 grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-800">
                                    {Object.entries(documentChecklist).map(([key, label]) => (
                                        <label key={key} className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                                            <input
                                                type="checkbox"
                                                checked={form.submitted_documents.includes(key)}
                                                onChange={() => toggleDocument(key)}
                                                className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500"
                                            />
                                            <span>{label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* Office Use: Fee, Test, Status */}
                            <div>
                                <h4 className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
                                    4. Admission Fee, Test &amp; Review Status
                                </h4>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Admission Fee (BDT)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={form.admission_fee_amount}
                                            onChange={(e) =>
                                                setForm({ ...form, admission_fee_amount: e.target.value })
                                            }
                                            className={inputClass}
                                        />
                                    </div>
                                    <div className="flex items-end pb-2">
                                        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                                            <input
                                                type="checkbox"
                                                checked={form.fee_paid}
                                                onChange={(e) => setForm({ ...form, fee_paid: e.target.checked })}
                                                className="h-4 w-4 rounded border-slate-300 text-accent-600"
                                            />
                                            Admission Fee Paid
                                        </label>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Payment Reference
                                        </label>
                                        <input
                                            value={form.payment_reference}
                                            onChange={(e) => setForm({ ...form, payment_reference: e.target.value })}
                                            placeholder="Receipt / bKash TrxID"
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Application Status
                                        </label>
                                        <select
                                            value={form.status}
                                            onChange={(e) => setForm({ ...form, status: e.target.value })}
                                            className={inputClass}
                                        >
                                            <option value="pending">Pending</option>
                                            <option value="under_review">Under Review</option>
                                            <option value="approved">Approved</option>
                                            <option value="rejected">Rejected</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Admission Test Date
                                        </label>
                                        <input
                                            type="date"
                                            value={form.admission_test_date}
                                            onChange={(e) => setForm({ ...form, admission_test_date: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Admission Test Score
                                        </label>
                                        <input
                                            type="number"
                                            step="0.5"
                                            value={form.admission_test_score}
                                            onChange={(e) => setForm({ ...form, admission_test_score: e.target.value })}
                                            className={inputClass}
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                                            Office Remarks
                                        </label>
                                        <input
                                            value={form.remarks}
                                            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                                            placeholder="Verification notes or interview feedback"
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700 disabled:opacity-60"
                            >
                                {saving
                                    ? 'Saving…'
                                    : editingApp
                                      ? 'Update Application'
                                      : 'Save Admission Application'}
                            </button>
                        </div>
                    </form>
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
