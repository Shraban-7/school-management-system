import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { DefaultLogoEmblem } from '@/components/AppLogo';
import { useSidebarStack } from '@/composables/useNavStack';
import { useI18n } from '@/composables/useI18n';
import type { SidebarConfig } from '@/types/sidebar';

type Field = {
    key: string;
    label: string;
    value: string | number | boolean;
    type: 'text' | 'email' | 'number' | 'toggle' | 'boolean' | 'select';
    options?: string[];
};

export interface MandatorySchool {
    name_en: string | null;
    name_bn: string | null;
    eiin_number: number | string | null;
    board_affiliation: string | null;
    mpo_status: boolean;
    established_year: number | string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    headmaster_name_en?: string | null;
    headmaster_name_bn?: string | null;
    logo_url: string | null;
}

export interface GatewaySettingsProps {
    id?: number;
    sms_provider: string;
    sms_api_key: string | null;
    sms_sender_id: string | null;
    sms_api_url: string | null;
    sms_enabled: boolean;
    mail_mailer: string;
    mail_host: string | null;
    mail_port: number;
    mail_username: string | null;
    mail_password?: string | null;
    mail_encryption: string | null;
    mail_from_address: string | null;
    mail_from_name: string | null;
    email_enabled: boolean;
}

interface AdminSettingsProps {
    groups?: { title: string; fields: Field[] }[];
    sidebar: SidebarConfig;
    school?: MandatorySchool;
    commSettings?: GatewaySettingsProps;
}

export default function AdminSettings({ groups = [], sidebar, school, commSettings }: AdminSettingsProps) {
    const { t, isBangla, formatNumber } = useI18n();
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        if (sidebar) {
            sidebarStack.set(sidebar);
        }
    }, [sidebar]);

    const page = usePage();
    const props = page.props as Record<string, unknown>;
    const flash = (props.flash as { message?: string | null; error?: string | null })?.message ?? null;

    const [activeTab, setActiveTab] = useState<'institution' | 'communication' | 'system' | 'hardware'>('institution');

    // Mandatory Institution Management Form state
    const [instForm, setInstForm] = useState({
        name_en: school?.name_en ?? '',
        name_bn: school?.name_bn ?? '',
        eiin_number: school?.eiin_number ?? '',
        board_affiliation: school?.board_affiliation ?? '',
        mpo_status: school?.mpo_status ?? false,
        established_year: school?.established_year ?? '',
        address: school?.address ?? '',
        phone: school?.phone ?? '',
        email: school?.email ?? '',
        website: school?.website ?? '',
        headmaster_name_en: school?.headmaster_name_en ?? '',
        headmaster_name_bn: school?.headmaster_name_bn ?? '',
        remove_logo: false,
    });

    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Gateway settings state
    const [gwForm, setGwForm] = useState<GatewaySettingsProps>({
        sms_provider: commSettings?.sms_provider ?? 'generic_http',
        sms_api_key: commSettings?.sms_api_key ?? '',
        sms_sender_id: commSettings?.sms_sender_id ?? 'SMS-APP',
        sms_api_url: commSettings?.sms_api_url ?? '',
        sms_enabled: commSettings?.sms_enabled ?? true,
        mail_mailer: commSettings?.mail_mailer ?? 'smtp',
        mail_host: commSettings?.mail_host ?? '',
        mail_port: commSettings?.mail_port ?? 587,
        mail_username: commSettings?.mail_username ?? '',
        mail_password: commSettings?.mail_password ?? '',
        mail_encryption: commSettings?.mail_encryption ?? 'tls',
        mail_from_address: commSettings?.mail_from_address ?? '',
        mail_from_name: commSettings?.mail_from_name ?? (school?.name_en ?? ''),
        email_enabled: commSettings?.email_enabled ?? true,
    });
    const [isSavingGw, setIsSavingGw] = useState(false);

    // System settings state
    const [sysValues, setSysValues] = useState<Record<string, string | number | boolean>>(() =>
        Object.fromEntries(
            groups.flatMap((group) =>
                group.fields.map((field) => [field.key, field.value]),
            ),
        ),
    );

    function submitGateways(e: React.FormEvent) {
        e.preventDefault();
        setIsSavingGw(true);
        router.put(
            '/admin/communication/settings',
            { ...gwForm },
            {
                onSuccess: () => setIsSavingGw(false),
                onError: () => setIsSavingGw(false),
            },
        );
    }

    function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] ?? null;
        setLogoFile(file);
        if (file) {
            setLogoPreview(URL.createObjectURL(file));
            setInstForm((prev) => ({ ...prev, remove_logo: false }));
        } else {
            setLogoPreview(null);
        }
    }

    function submitInstitution(e: React.FormEvent) {
        e.preventDefault();
        setIsSaving(true);
        router.post(
            '/admin/settings',
            {
                _method: 'put',
                ...instForm,
                established_year: instForm.established_year || null,
                logo: logoFile,
            },
            {
                forceFormData: true,
                onError: (err) => {
                    setErrors(err);
                    setIsSaving(false);
                },
                onSuccess: () => {
                    setErrors({});
                    setLogoFile(null);
                    setLogoPreview(null);
                    setIsSaving(false);
                    setInstForm((prev) => ({
                        ...prev,
                        remove_logo: false,
                    }));
                },
            },
        );
    }

    const inputClass =
        'mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';
    const labelClass = 'block text-sm font-medium text-slate-700 dark:text-slate-300';
    const sectionClass =
        'rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900';
    const sectionTitleClass = 'text-base font-semibold text-slate-900 dark:text-slate-100';
    const errorClass = 'mt-1 text-xs text-rose-500';

    return (
        <DashboardLayout>
            <Head title={t('settings.title', {}, 'Settings')} />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {t('common.management', {}, 'Management')} &amp; {t('sidebar.system', {}, 'System')}
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            {t('settings.title', {}, 'Settings')}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {t('settings.subtitle', {}, 'Configure mandatory institutional identity for official management documents and system preferences.')}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            href="/admin/settings/zkteco"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                            <AppIcon name="server" className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            {t('settings.zkteco_settings', {}, 'ZKTeco Biometrics & RFID')}
                        </Link>
                    </div>
                </header>

                {flash && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                        <AppIcon name="check" className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{flash}</span>
                    </div>
                )}

                {/* Tab Navigation */}
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setActiveTab('institution')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'institution'
                                ? 'bg-accent-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                        }`}
                    >
                        <AppIcon name="cog" className="h-4 w-4" />
                        {t('settings.school_profile', {}, 'Institution Profile (Mandatory)')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('communication')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'communication'
                                ? 'bg-accent-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                        }`}
                    >
                        <AppIcon name="mail" className="h-4 w-4" />
                        {t('communication.title', {}, 'SMS & Email Gateways')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('system')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'system'
                                ? 'bg-accent-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                        }`}
                    >
                        <AppIcon name="settings" className="h-4 w-4" />
                        {t('sidebar.settings', {}, 'System Variables')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('hardware')}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                            activeTab === 'hardware'
                                ? 'bg-accent-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                        }`}
                    >
                        <AppIcon name="server" className="h-4 w-4" />
                        {t('sidebar.zkteco', {}, 'Biometrics & Hardware')}
                    </button>
                </div>

                {/* TAB 1: Mandatory Institution Profile */}
                {activeTab === 'institution' && (
                    <form onSubmit={submitInstitution} className="space-y-6">
                        <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
                            <span className="font-semibold uppercase tracking-wider">{t('settings.mandatory_title', {}, 'Mandatory Management Information:')}</span>{' '}
                            {t('settings.mandatory_notice', {}, 'The details below are permanently printed on official student ID cards, monthly fee receipts, grade sheets, transcripts, and exam admit cards.')}
                        </div>

                        {/* Identity & Accreditation */}
                        <section className={sectionClass}>
                            <h2 className={sectionTitleClass}>{t('settings.identity_section', {}, 'Institutional Identity & Accreditation')}</h2>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Official registered details with the Ministry of Education and Education Board.
                            </p>

                            <div className="mt-5 grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="name_en" className={labelClass}>
                                        {t('settings.school_name_en', {}, 'Institution Name (English)')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="name_en"
                                        type="text"
                                        required
                                        value={instForm.name_en}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, name_en: e.target.value }))}
                                        placeholder="e.g. Dhaka Muslim High School"
                                        className={`${inputClass} ${errors.name_en ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.name_en && <p className={errorClass}>{errors.name_en}</p>}
                                </div>

                                <div>
                                    <label htmlFor="name_bn" className={labelClass}>
                                        {t('settings.school_name_bn', {}, 'Institution Name (Bangla)')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="name_bn"
                                        type="text"
                                        required
                                        value={instForm.name_bn}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, name_bn: e.target.value }))}
                                        placeholder="e.g. ঢাকা মুসলিম উচ্চ বিদ্যালয়"
                                        className={`${inputClass} ${errors.name_bn ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.name_bn && <p className={errorClass}>{errors.name_bn}</p>}
                                </div>

                                <div>
                                    <label htmlFor="eiin_number" className={labelClass}>
                                        {t('settings.eiin', {}, 'EIIN Number')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="eiin_number"
                                        type="number"
                                        required
                                        value={instForm.eiin_number}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, eiin_number: e.target.value }))}
                                        placeholder="e.g. 108201"
                                        className={`${inputClass} ${errors.eiin_number ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.eiin_number && <p className={errorClass}>{errors.eiin_number}</p>}
                                </div>

                                <div>
                                    <label htmlFor="board_affiliation" className={labelClass}>
                                        {t('settings.board', {}, 'Education Board Affiliation')} <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="board_affiliation"
                                        type="text"
                                        required
                                        value={instForm.board_affiliation}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, board_affiliation: e.target.value }))}
                                        placeholder="e.g. Dhaka, Rajshahi, Technical, Madrasah"
                                        className={`${inputClass} ${errors.board_affiliation ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.board_affiliation && <p className={errorClass}>{errors.board_affiliation}</p>}
                                </div>

                                <div>
                                    <label htmlFor="established_year" className={labelClass}>
                                        {t('settings.established_year', {}, 'Year Established')}
                                    </label>
                                    <input
                                        id="established_year"
                                        type="number"
                                        min={1800}
                                        max={2100}
                                        value={instForm.established_year}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, established_year: e.target.value }))}
                                        placeholder="e.g. 1985"
                                        className={`${inputClass} ${errors.established_year ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.established_year && <p className={errorClass}>{errors.established_year}</p>}
                                </div>

                                <div className="flex items-center gap-3 pt-6">
                                    <input
                                        id="mpo_status"
                                        type="checkbox"
                                        checked={instForm.mpo_status}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, mpo_status: e.target.checked }))}
                                        className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 dark:border-slate-700"
                                    />
                                    <div>
                                        <label htmlFor="mpo_status" className="text-sm font-medium text-slate-800 dark:text-slate-200">
                                            {t('settings.mpo_status', {}, 'MPO Enlisted Institution')}
                                        </label>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Check if the institution receives government monthly pay order (MPO) subvention.
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="headmaster_name_en" className={labelClass}>
                                        {t('settings.headmaster_name_en', {}, 'Headmaster / Principal Name (English)')}
                                    </label>
                                    <input
                                        id="headmaster_name_en"
                                        type="text"
                                        value={instForm.headmaster_name_en}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, headmaster_name_en: e.target.value }))}
                                        placeholder="e.g. Md. Abdul Karim"
                                        className={`${inputClass} ${errors.headmaster_name_en ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.headmaster_name_en && <p className={errorClass}>{errors.headmaster_name_en}</p>}
                                </div>

                                <div>
                                    <label htmlFor="headmaster_name_bn" className={labelClass}>
                                        {t('settings.headmaster_name_bn', {}, 'Headmaster / Principal Name (Bangla)')}
                                    </label>
                                    <input
                                        id="headmaster_name_bn"
                                        type="text"
                                        value={instForm.headmaster_name_bn}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, headmaster_name_bn: e.target.value }))}
                                        placeholder="e.g. মোঃ আব্দুল করিম"
                                        className={`${inputClass} ${errors.headmaster_name_bn ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.headmaster_name_bn && <p className={errorClass}>{errors.headmaster_name_bn}</p>}
                                </div>
                            </div>
                        </section>

                        {/* Administrative Contact & Location */}
                        <section className={sectionClass}>
                            <h2 className={sectionTitleClass}>{t('site.contact_office', {}, 'Administrative Contact & Campus')}</h2>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Official communication channels used for notices, reports, and parent communication.
                            </p>

                            <div className="mt-5 grid gap-5 sm:grid-cols-2">
                                <div className="sm:col-span-2">
                                    <label htmlFor="address" className={labelClass}>
                                        {t('settings.address', {}, 'Campus / Institutional Address')}
                                    </label>
                                    <textarea
                                        id="address"
                                        rows={2}
                                        value={instForm.address}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, address: e.target.value }))}
                                        placeholder="Street, City/Upazila, District, Postal Code"
                                        className={`${inputClass} ${errors.address ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.address && <p className={errorClass}>{errors.address}</p>}
                                </div>

                                <div>
                                    <label htmlFor="phone" className={labelClass}>
                                        {t('settings.phone', {}, 'Official Telephone / Mobile')}
                                    </label>
                                    <input
                                        id="phone"
                                        type="text"
                                        value={instForm.phone}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, phone: e.target.value }))}
                                        placeholder="+8801XXXXXXXXX"
                                        className={`${inputClass} ${errors.phone ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.phone && <p className={errorClass}>{errors.phone}</p>}
                                </div>

                                <div>
                                    <label htmlFor="email" className={labelClass}>
                                        {t('settings.email', {}, 'Official Email Address')}
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={instForm.email}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, email: e.target.value }))}
                                        placeholder="admin@school.edu.bd"
                                        className={`${inputClass} ${errors.email ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.email && <p className={errorClass}>{errors.email}</p>}
                                </div>

                                <div className="sm:col-span-2">
                                    <label htmlFor="website" className={labelClass}>
                                        {t('settings.website', {}, 'Official Website / Portal URL (Optional)')}
                                    </label>
                                    <input
                                        id="website"
                                        type="url"
                                        value={instForm.website}
                                        onChange={(e) => setInstForm((prev) => ({ ...prev, website: e.target.value }))}
                                        placeholder="https://school.edu.bd"
                                        className={`${inputClass} ${errors.website ? 'border-rose-500' : ''}`}
                                    />
                                    {errors.website && <p className={errorClass}>{errors.website}</p>}
                                </div>
                            </div>
                        </section>

                        {/* Institutional Logo */}
                        <section className={sectionClass}>
                            <h2 className={sectionTitleClass}>{t('settings.logo', {}, 'Institutional Logo & Seal')}</h2>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                This official emblem appears on student ID cards, exam admit cards, payment vouchers, marksheets, and report cards.
                            </p>

                            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-start">
                                <div className="flex flex-col items-center gap-2">
                                    <div className="flex h-24 w-24 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 shadow-inner dark:border-slate-700 dark:bg-slate-950">
                                        {logoPreview ? (
                                            <img
                                                src={logoPreview}
                                                alt="New logo preview"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        ) : school?.logo_url && !instForm.remove_logo ? (
                                            <img
                                                key={school.logo_url}
                                                src={school.logo_url}
                                                alt="Current logo"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        ) : (
                                            <DefaultLogoEmblem className="h-16 w-16 rounded-xl" />
                                        )}
                                    </div>
                                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                        {school?.logo_url && !instForm.remove_logo ? 'Uploaded Logo' : 'Default School Crest'}
                                    </span>
                                </div>

                                <div className="flex-1 space-y-3">
                                    <div>
                                        <label htmlFor="logo_file" className={labelClass}>
                                            Upload New Logo Image
                                        </label>
                                        <input
                                            id="logo_file"
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                            onChange={handleLogoChange}
                                            className="mt-1 block w-full text-xs text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-accent-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-accent-700 hover:file:bg-accent-100 dark:file:bg-slate-800 dark:file:text-slate-200"
                                        />
                                        {errors.logo && <p className={errorClass}>{errors.logo}</p>}
                                    </div>

                                    {school?.logo_url && (
                                        <div className="flex items-center gap-2 pt-1">
                                            <input
                                                id="remove_logo"
                                                type="checkbox"
                                                checked={instForm.remove_logo}
                                                onChange={(e) => {
                                                    setInstForm((prev) => ({ ...prev, remove_logo: e.target.checked }));
                                                    if (e.target.checked) {
                                                        setLogoPreview(null);
                                                        setLogoFile(null);
                                                    }
                                                }}
                                                className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 dark:border-slate-700"
                                            />
                                            <label htmlFor="remove_logo" className="text-xs text-rose-600 font-medium dark:text-rose-400">
                                                Remove existing institutional logo
                                            </label>
                                        </div>
                                    )}

                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Recommended: PNG or SVG with transparent background (square 300x300 px). Max size 2 MB.
                                    </p>
                                </div>
                            </div>
                        </section>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-50"
                            >
                                <AppIcon name="check" className="h-4 w-4" />
                                {isSaving ? t('common.saving', {}, 'Saving Changes...') : t('common.save_changes', {}, 'Save Institution Profile')}
                            </button>
                        </div>
                    </form>
                )}

                {/* TAB 2: System Variables */}
                {activeTab === 'system' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {groups.map((group) => (
                                <section
                                    key={group.title}
                                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        {group.title}
                                    </h2>
                                    <dl className="mt-4 space-y-4">
                                        {group.fields.map((field) => (
                                            <div
                                                key={field.key}
                                                className="flex items-center justify-between gap-4"
                                            >
                                                <label
                                                    htmlFor={`field-${field.key}`}
                                                    className="text-sm font-medium text-slate-700 dark:text-slate-200"
                                                >
                                                    {field.label}
                                                </label>
                                                <div className="max-w-xs flex-1">
                                                    {field.type === 'text' ||
                                                    field.type === 'email' ||
                                                    field.type === 'number' ? (
                                                        <input
                                                            id={`field-${field.key}`}
                                                            value={String(sysValues[field.key] ?? '')}
                                                            onChange={(e) =>
                                                                setSysValues((prev) => ({
                                                                    ...prev,
                                                                    [field.key]: e.target.value,
                                                                }))
                                                            }
                                                            type={field.type}
                                                            className="h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                                        />
                                                    ) : field.type === 'toggle' || field.type === 'boolean' ? (
                                                        <button
                                                            type="button"
                                                            role="switch"
                                                            aria-checked={!!sysValues[field.key]}
                                                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                                                                sysValues[field.key]
                                                                    ? 'bg-accent-600'
                                                                    : 'bg-slate-200 dark:bg-slate-700'
                                                            }`}
                                                            onClick={() =>
                                                                setSysValues((prev) => ({
                                                                    ...prev,
                                                                    [field.key]: !prev[field.key],
                                                                }))
                                                            }
                                                        >
                                                            <span
                                                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                                                                    sysValues[field.key]
                                                                        ? 'translate-x-6'
                                                                        : 'translate-x-1'
                                                                }`}
                                                            />
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))}
                                    </dl>
                                </section>
                            ))}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => router.put('/admin/settings/system', { values: sysValues }, { preserveScroll: true })}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                            >
                                <AppIcon name="check" className="h-4 w-4" />
                                Save System Defaults
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB 3: Biometrics & Hardware */}
                {activeTab === 'hardware' && (
                    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                                    <AppIcon name="server" className="h-6 w-6" />
                                </div>
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        ZKTeco Biometric Devices &amp; Attendance Hub
                                    </h2>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        Direct TCP/IP socket connection, USB punch log upload, and ADMS push server configuration.
                                    </p>
                                </div>
                            </div>

                            <Link
                                href="/admin/settings/zkteco"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                            >
                                <AppIcon name="cog" className="h-4 w-4" />
                                Manage ZKTeco Devices
                            </Link>
                        </div>

                        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3 dark:border-slate-800">
                            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                                <span className="text-xs font-medium text-slate-500 uppercase dark:text-slate-400">Connection Mode</span>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    TCP/IP Socket + USB Import
                                </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                                <span className="text-xs font-medium text-slate-500 uppercase dark:text-slate-400">Supported Devices</span>
                                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    ZKTeco K40, IN01, UFace, F18 &amp; standard RFID
                                </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                                <span className="text-xs font-medium text-slate-500 uppercase dark:text-slate-400">Status</span>
                                <p className="mt-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                                    Plug &amp; Play Ready
                                </p>
                            </div>
                        </div>
                    </section>
                )}

                {/* TAB: SMS & EMAIL GATEWAYS */}
                {activeTab === 'communication' && (
                    <form onSubmit={submitGateways} className="space-y-6">
                        <div className="flex flex-col gap-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-indigo-900/60 dark:bg-indigo-950/40">
                            <div>
                                <h3 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                                    Broadcast &amp; Message Delivery Hub
                                </h3>
                                <p className="text-xs text-indigo-800 dark:text-indigo-300">
                                    Manage audience dispatches, dynamic email templates, and view message transmission history.
                                </p>
                            </div>
                            <Link
                                href="/admin/communication/messages"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-accent-700 shrink-0"
                            >
                                <AppIcon name="megaphone" className="h-4 w-4" />
                                Open Broadcast &amp; Messaging Hub
                            </Link>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            {/* SMS Gateway Settings */}
                            <section className={sectionClass}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <AppIcon name="phone" className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                            SMS Gateway Configuration
                                        </h2>
                                    </div>
                                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        <input
                                            type="checkbox"
                                            checked={gwForm.sms_enabled}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, sms_enabled: e.target.checked }))}
                                            className="h-4 w-4 rounded border-slate-300 text-accent-600"
                                        />
                                        Enable SMS
                                    </label>
                                </div>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    Connect any HTTP SMS gateway (e.g. BulkSMS BD, Greenweb, Twilio, Onnorokom, or Generic API).
                                </p>

                                <div className="mt-5 space-y-4">
                                    <div>
                                        <label className={labelClass}>SMS Provider</label>
                                        <select
                                            value={gwForm.sms_provider}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, sms_provider: e.target.value }))}
                                            className={inputClass}
                                        >
                                            <option value="generic_http">Generic HTTP POST / GET API</option>
                                            <option value="bulksmsbd">BulkSMS BD</option>
                                            <option value="greenweb">Greenweb SMS</option>
                                            <option value="twilio">Twilio</option>
                                            <option value="simulator">Development Simulator (Logs only)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label className={labelClass}>API Endpoint URL</label>
                                        <input
                                            type="text"
                                            value={gwForm.sms_api_url ?? ''}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, sms_api_url: e.target.value }))}
                                            placeholder="https://api.sms-provider.com/v2/send"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>API Secret Key / Token</label>
                                        <input
                                            type="password"
                                            value={gwForm.sms_api_key ?? ''}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, sms_api_key: e.target.value }))}
                                            placeholder="••••••••••••••••"
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label className={labelClass}>Masking / Sender ID</label>
                                        <input
                                            type="text"
                                            value={gwForm.sms_sender_id ?? ''}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, sms_sender_id: e.target.value }))}
                                            placeholder="e.g. SMS-APP or approved sender ID"
                                            className={inputClass}
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Email / SMTP Settings */}
                            <section className={sectionClass}>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <AppIcon name="mail" className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                                        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                            Email / SMTP Settings
                                        </h2>
                                    </div>
                                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        <input
                                            type="checkbox"
                                            checked={gwForm.email_enabled}
                                            onChange={(e) => setGwForm((prev) => ({ ...prev, email_enabled: e.target.checked }))}
                                            className="h-4 w-4 rounded border-slate-300 text-accent-600"
                                        />
                                        Enable Email
                                    </label>
                                </div>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                    SMTP server configuration for sending custom templated emails.
                                </p>

                                <div className="mt-5 space-y-4">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={labelClass}>Mailer Transport</label>
                                            <select
                                                value={gwForm.mail_mailer}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_mailer: e.target.value }))}
                                                className={inputClass}
                                            >
                                                <option value="smtp">SMTP</option>
                                                <option value="mailgun">Mailgun</option>
                                                <option value="ses">Amazon SES</option>
                                                <option value="log">Local Log (Testing)</option>
                                            </select>
                                        </div>

                                        <div>
                                            <label className={labelClass}>SMTP Host</label>
                                            <input
                                                type="text"
                                                value={gwForm.mail_host ?? ''}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_host: e.target.value }))}
                                                placeholder="smtp.mailtrap.io"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={labelClass}>SMTP Port</label>
                                            <input
                                                type="number"
                                                value={gwForm.mail_port}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_port: parseInt(e.target.value, 10) || 587 }))}
                                                className={inputClass}
                                            />
                                        </div>

                                        <div>
                                            <label className={labelClass}>Encryption</label>
                                            <select
                                                value={gwForm.mail_encryption ?? 'tls'}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_encryption: e.target.value }))}
                                                className={inputClass}
                                            >
                                                <option value="tls">TLS</option>
                                                <option value="ssl">SSL</option>
                                                <option value="null">None</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={labelClass}>Username</label>
                                            <input
                                                type="text"
                                                value={gwForm.mail_username ?? ''}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_username: e.target.value }))}
                                                placeholder="smtp-user"
                                                className={inputClass}
                                            />
                                        </div>

                                        <div>
                                            <label className={labelClass}>Password</label>
                                            <input
                                                type="password"
                                                value={gwForm.mail_password ?? ''}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_password: e.target.value }))}
                                                placeholder="••••••••"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className={labelClass}>From Sender Email</label>
                                            <input
                                                type="email"
                                                value={gwForm.mail_from_address ?? ''}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_from_address: e.target.value }))}
                                                placeholder="noreply@school.edu.bd"
                                                className={inputClass}
                                            />
                                        </div>

                                        <div>
                                            <label className={labelClass}>From Sender Name</label>
                                            <input
                                                type="text"
                                                value={gwForm.mail_from_name ?? ''}
                                                onChange={(e) => setGwForm((prev) => ({ ...prev, mail_from_name: e.target.value }))}
                                                placeholder={school?.name_en ?? 'School SMS'}
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={isSavingGw}
                                className="inline-flex items-center gap-2 rounded-lg bg-accent-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 disabled:opacity-50"
                            >
                                <AppIcon name="check" className="h-4 w-4" />
                                {isSavingGw ? 'Saving Gateways...' : 'Save Gateway Credentials'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </DashboardLayout>
    );
}
