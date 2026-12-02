import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { CertificateSheet, type CertificateStudentData } from '@/components/CertificateSheet';
import { DocumentTemplateStudioModal } from '@/components/DocumentTemplateStudioModal';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import {
    IdCardSheet,
    type IdCardSchoolInfo,
    type IdCardStudentData,
    type IdCardTemplateConfig,
} from '@/components/IdCardSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

export interface IdCardTemplate extends IdCardTemplateConfig {
    id: number;
    name: string;
    is_default: boolean;
}

interface StudentItem extends IdCardStudentData {
    class_label: string;
    mother_name_en?: string | null;
    board_roll?: string | null;
    board_registration_no?: string | null;
}

interface Props {
    school?: IdCardSchoolInfo;
    classes: Array<{ id: number; label: string }>;
    templates?: IdCardTemplate[];
    certTemplates?: DocumentTemplate[];
    students: StudentItem[];
    filters: { class_id: number | null; template_id?: number | null; cert_template_id?: number | null };
    sidebar: SidebarConfig;
}

const FALLBACK_ID_TEMPLATE: IdCardTemplateConfig = {
    name: 'Bangladesh Standard Vertical CR80 ID Card',
    style: 'classic_vertical',
    orientation: 'portrait',
    header_title_en: 'STUDENT IDENTITY CARD',
    header_title_bn: 'শিক্ষার্থী পরিচয়পত্র',
    sub_header_en: 'Official Student Pass',
    accent_color: '#1e3a8a',
    cards_per_row: 3,
    show_photo: true,
    show_blood_group: true,
    show_father_name: true,
    show_guardian_phone: true,
    show_address: false,
    show_dob: true,
    show_watermark: true,
    show_qr_code: true,
    valid_until_label: 'Valid until: December 2026',
    authority_label_en: 'Headmaster / Principal',
    authority_label_bn: 'প্রধান শিক্ষক / অধ্যক্ষ',
    back_notice_en: 'If found, please return to the school office or call the campus contact number.',
};

const SAMPLE_STUDENT: IdCardStudentData = {
    id: 0,
    student_uid: 'STU-2026-0001',
    name_en: 'Nusrat Jahan (Sample Preview)',
    name_bn: 'নুসরাত জাহান',
    roll_number: '01',
    blood_group: 'O+',
    date_of_birth: '2011-04-12',
    gender: 'Female',
    father_name_en: 'Md. Shahidul Islam',
    guardian_phone: '01711000000',
    permanent_address: '15 Bakshi Bazar Road, Dhaka-1211',
    class_level: 'Class 9',
    section_name: 'A',
    version: 'Bangla',
    shift: 'morning',
    session_name: '2026',
    photo_url: null,
};

export default function CertificatesIndex({
    school,
    classes,
    templates = [],
    certTemplates = [],
    students,
    filters,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { flash?: { message?: string }; school?: IdCardSchoolInfo };
    const flash = pageProps.flash?.message;
    const effectiveSchool: IdCardSchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [classId, setClassId] = useState(filters.class_id ? String(filters.class_id) : '');
    const [templateId, setTemplateId] = useState(
        filters.template_id ? String(filters.template_id) : templates[0]?.id ? String(templates[0].id) : '',
    );
    const [certTemplateId, setCertTemplateId] = useState(
        filters.cert_template_id ? String(filters.cert_template_id) : certTemplates[0]?.id ? String(certTemplates[0].id) : '',
    );

    const activeTemplate = templates.find((t) => String(t.id) === String(templateId)) ?? templates[0];
    const effectiveTemplate: IdCardTemplateConfig = activeTemplate ?? FALLBACK_ID_TEMPLATE;

    const activeCertTemplate = certTemplates.find((t) => String(t.id) === String(certTemplateId)) ?? certTemplates[0];
    const effectiveCertTemplate: DocumentTemplateConfig = activeCertTemplate ?? FALLBACK_DOCUMENT_TEMPLATES.certificate;

    useEffect(() => {
        if (certTemplates.length > 0 && !certTemplates.some((t) => String(t.id) === String(certTemplateId))) {
            setCertTemplateId(String(certTemplates[0].id));
        }
    }, [certTemplates, certTemplateId]);

    const [showLivePreview, setShowLivePreview] = useState(true);
    const [previewStudentId, setPreviewStudentId] = useState(students[0]?.id ? String(students[0].id) : '');
    const [previewModalStudent, setPreviewModalStudent] = useState<StudentItem | null>(null);
    const [certPreviewModal, setCertPreviewModal] = useState<{
        student: StudentItem;
        type: 'tc' | 'testimonial' | 'studentship';
    } | null>(null);
    const [certStudioOpen, setCertStudioOpen] = useState(false);
    const [editingCertTpl, setEditingCertTpl] = useState<DocumentTemplate | null>(null);
    const [studioOpen, setStudioOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(false);
    const [idStudioMobileTab, setIdStudioMobileTab] = useState<'edit' | 'preview'>('edit');

    useEffect(() => {
        setPreviewStudentId((current) => {
            if (current && students.some((s) => String(s.id) === current)) {
                return current;
            }
            return students[0]?.id ? String(students[0].id) : '';
        });
    }, [students]);

    const selectedPreviewStudent = students.find((s) => String(s.id) === previewStudentId) ?? students[0] ?? null;
    const previewCardStudent: IdCardStudentData = selectedPreviewStudent ?? SAMPLE_STUDENT;

    const tplForm = useForm({
        name: activeTemplate?.name ?? 'Bangladesh Standard Vertical CR80 ID Card',
        style: activeTemplate?.style ?? ('classic_vertical' as IdCardTemplateConfig['style']),
        orientation: activeTemplate?.orientation ?? ('portrait' as IdCardTemplateConfig['orientation']),
        header_title_en: activeTemplate?.header_title_en ?? 'STUDENT IDENTITY CARD',
        header_title_bn: activeTemplate?.header_title_bn ?? 'শিক্ষার্থী পরিচয়পত্র',
        sub_header_en: activeTemplate?.sub_header_en ?? 'Official Student Pass',
        accent_color: activeTemplate?.accent_color ?? '#1e3a8a',
        cards_per_row: activeTemplate?.cards_per_row ?? 3,
        show_photo: activeTemplate?.show_photo ?? true,
        show_blood_group: activeTemplate?.show_blood_group ?? true,
        show_father_name: activeTemplate?.show_father_name ?? true,
        show_guardian_phone: activeTemplate?.show_guardian_phone ?? true,
        show_address: activeTemplate?.show_address ?? false,
        show_dob: activeTemplate?.show_dob ?? true,
        show_watermark: activeTemplate?.show_watermark ?? true,
        show_qr_code: activeTemplate?.show_qr_code ?? true,
        valid_until_label: activeTemplate?.valid_until_label ?? 'Valid until: December 2026',
        authority_label_en: activeTemplate?.authority_label_en ?? 'Headmaster / Principal',
        authority_label_bn: activeTemplate?.authority_label_bn ?? 'প্রধান শিক্ষক / অধ্যক্ষ',
        back_notice_en: activeTemplate?.back_notice_en ?? '',
        is_default: activeTemplate?.is_default ?? true,
    });

    function loadSelection(nextClass = classId, nextTemplate = templateId) {
        router.get(
            '/admin/certificates',
            { class_id: nextClass || undefined, template_id: nextTemplate || undefined },
            { preserveState: false },
        );
    }

    function openTemplateModal(createNew = false) {
        if (createNew) {
            setEditingTemplate(false);
            tplForm.setData({
                ...tplForm.data,
                name: 'Landscape Smart CR80 Student ID',
                style: 'landscape_smart',
                orientation: 'landscape',
                accent_color: '#0f766e',
                cards_per_row: 2,
                is_default: false,
            });
        } else if (activeTemplate) {
            setEditingTemplate(true);
            tplForm.setData({
                name: activeTemplate.name,
                style: activeTemplate.style,
                orientation: activeTemplate.orientation,
                header_title_en: activeTemplate.header_title_en,
                header_title_bn: activeTemplate.header_title_bn,
                sub_header_en: activeTemplate.sub_header_en ?? '',
                accent_color: activeTemplate.accent_color,
                cards_per_row: activeTemplate.cards_per_row,
                show_photo: activeTemplate.show_photo,
                show_blood_group: activeTemplate.show_blood_group,
                show_father_name: activeTemplate.show_father_name,
                show_guardian_phone: activeTemplate.show_guardian_phone,
                show_address: activeTemplate.show_address,
                show_dob: activeTemplate.show_dob,
                show_watermark: activeTemplate.show_watermark,
                show_qr_code: activeTemplate.show_qr_code,
                valid_until_label: activeTemplate.valid_until_label ?? '',
                authority_label_en: activeTemplate.authority_label_en,
                authority_label_bn: activeTemplate.authority_label_bn,
                back_notice_en: activeTemplate.back_notice_en ?? '',
                is_default: activeTemplate.is_default,
            });
        }
        setStudioOpen(true);
    }

    function saveTemplate(e: React.FormEvent) {
        e.preventDefault();
        if (editingTemplate && activeTemplate) {
            tplForm.put(`/admin/certificates/id-cards/templates/${activeTemplate.id}`, {
                preserveScroll: true,
                onSuccess: () => setStudioOpen(false),
            });
        } else {
            tplForm.post('/admin/certificates/id-cards/templates', {
                preserveScroll: true,
                onSuccess: () => setStudioOpen(false),
            });
        }
    }

    const bulkPrintParams = new URLSearchParams();
    if (classId) bulkPrintParams.set('class_id', classId);
    if (templateId) bulkPrintParams.set('template_id', templateId);
    const bulkPrintHref = `/admin/certificates/id-cards/print${bulkPrintParams.toString() ? `?${bulkPrintParams.toString()}` : ''}`;

    return (
        <DashboardLayout>
            <Head title="ID Cards & Official Certificates" />

            <div className="space-y-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Official Documents</p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Student ID Cards, TC &amp; Testimonials (আইডি কার্ড ও সনদপত্র)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Customize Student ID Card templates, preview live CR80 cards, bulk print by class, or issue Transfer &amp; Character Testimonials.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => openTemplateModal(false)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-4 w-4" />
                            Customize ID Template
                        </button>
                        <button
                            type="button"
                            onClick={() => openTemplateModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="plus" className="h-4 w-4" />
                            New ID Template
                        </button>
                        <Link
                            href={bulkPrintHref}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700"
                        >
                            <AppIcon name="download" className="h-4 w-4" />
                            Print All Student ID Cards
                        </Link>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <section className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-slate-500">1. Filter by Class / Section</label>
                        <select
                            value={classId}
                            onChange={(e) => {
                                setClassId(e.target.value);
                                loadSelection(e.target.value, templateId);
                            }}
                            className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            <option value="">All Classes</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-slate-500">2. Active ID Card Template</label>
                        <select
                            value={templateId}
                            onChange={(e) => {
                                setTemplateId(e.target.value);
                                loadSelection(classId, e.target.value);
                            }}
                            className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            {templates.map((tpl) => (
                                <option key={tpl.id} value={tpl.id}>
                                    {tpl.name} ({tpl.orientation}){tpl.is_default ? ' ★ Default' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="min-w-0">
                        <label className="block text-xs font-medium text-slate-500">3. Certificate Template (TC / Testimonial)</label>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <select
                                value={certTemplateId}
                                onChange={(e) => setCertTemplateId(e.target.value)}
                                className="h-10 min-w-0 flex-1 rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                {certTemplates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                        {tpl.name} ({tpl.style}){tpl.is_default ? ' ★' : ''}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingCertTpl(activeCertTemplate ?? null);
                                    setCertStudioOpen(true);
                                }}
                                title="Customize Certificate Template"
                                className="h-10 rounded-md border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                            >
                                Studio
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingCertTpl(null);
                                    setCertStudioOpen(true);
                                }}
                                title="New Certificate Template"
                                className="h-10 rounded-md border border-slate-300 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                            >
                                +New
                            </button>
                        </div>
                    </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                    <span>
                        Active style: <strong className="capitalize">{effectiveTemplate.style.replace('_', ' ')}</strong> •{' '}
                        {effectiveTemplate.cards_per_row} per print row • Accent{' '}
                        <span className="inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: effectiveTemplate.accent_color }} />
                    </span>
                    <button
                        type="button"
                        onClick={() => setShowLivePreview((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                        <AppIcon name={showLivePreview ? 'eye-off' : 'eye'} className="h-3.5 w-3.5" />
                        {showLivePreview ? 'Hide Live ID Preview' : 'Show Live ID Preview'}
                    </button>
                </div>

                {showLivePreview && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                        Live ID Card Preview (আইডি কার্ড প্রিভিউ)
                                    </h2>
                                    {students.length === 0 ? (
                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                            Sample Student
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                            Live Institutional Card
                                        </span>
                                    )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    School logo, name, EIIN, student photo, barcode, and signature reflect directly on printed IDs.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {students.length > 0 && (
                                    <select
                                        aria-label="Preview Student ID Card"
                                        value={previewStudentId}
                                        onChange={(e) => setPreviewStudentId(e.target.value)}
                                        className="h-9 max-w-full rounded-md border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        {students.map((st) => (
                                            <option key={st.id} value={st.id}>
                                                Roll {st.roll_number} — {st.name_en}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                {selectedPreviewStudent && (
                                    <Link
                                        href={`/admin/certificates/id-cards/print?student_id=${selectedPreviewStudent.id}${templateId ? `&template_id=${templateId}` : ''}`}
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                                    >
                                        <AppIcon name="download" className="h-3.5 w-3.5" />
                                        Print This ID
                                    </Link>
                                )}
                            </div>
                        </div>
                        <div className="bg-slate-100/80 p-5 sm:p-6 dark:bg-slate-950/60">
                            <IdCardSheet
                                school={effectiveSchool}
                                template={effectiveTemplate}
                                student={previewCardStudent}
                            />
                        </div>
                    </section>
                )}

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                <tr>
                                    <th className="px-4 py-3">Roll / ID</th>
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Class</th>
                                    <th className="px-4 py-3 text-right">Printable Documents</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {students.map((s) => (
                                    <tr key={s.id}>
                                        <td className="px-4 py-3 font-mono text-xs">
                                            <div className="font-bold">Roll {s.roll_number}</div>
                                            <div className="text-slate-500">{s.student_uid}</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold">{s.name_en}</div>
                                            {s.name_bn && <div className="text-xs text-slate-500">{s.name_bn}</div>}
                                        </td>
                                        <td className="px-4 py-3 text-xs">{s.class_label}</td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewModalStudent(s)}
                                                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                                >
                                                    <AppIcon name="eye" className="h-3 w-3" />
                                                    Preview ID
                                                </button>
                                                <Link
                                                    href={`/admin/certificates/id-cards/print?student_id=${s.id}${templateId ? `&template_id=${templateId}` : ''}`}
                                                    className="inline-flex rounded bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                                                >
                                                    ID Card
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => setCertPreviewModal({ student: s, type: 'testimonial' })}
                                                    className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                                                >
                                                    <AppIcon name="eye" className="h-3 w-3" />
                                                    Preview Cert
                                                </button>
                                                <Link
                                                    href={`/admin/certificates/students/${s.id}/print?type=testimonial${certTemplateId ? `&template_id=${certTemplateId}` : ''}`}
                                                    className="inline-flex rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                                >
                                                    Testimonial
                                                </Link>
                                                <Link
                                                    href={`/admin/certificates/students/${s.id}/print?type=studentship${certTemplateId ? `&template_id=${certTemplateId}` : ''}`}
                                                    className="inline-flex rounded bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                                                >
                                                    Studentship
                                                </Link>
                                                <Link
                                                    href={`/admin/certificates/students/${s.id}/print?type=tc${certTemplateId ? `&template_id=${certTemplateId}` : ''}`}
                                                    className="inline-flex rounded bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                                >
                                                    TC (ছাড়পত্র)
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {previewModalStudent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    ID Card Preview — {previewModalStudent.name_en}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Roll {previewModalStudent.roll_number} • {effectiveTemplate.name || 'Default Template'}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/admin/certificates/id-cards/print?student_id=${previewModalStudent.id}${templateId ? `&template_id=${templateId}` : ''}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                                >
                                    <AppIcon name="download" className="h-3.5 w-3.5" />
                                    Print ID
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setPreviewModalStudent(null)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-4 sm:p-6 dark:bg-slate-950">
                            <IdCardSheet
                                school={effectiveSchool}
                                template={effectiveTemplate}
                                student={previewModalStudent}
                            />
                        </div>
                    </div>
                </div>
            )}

            {studioOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
                    <form
                        onSubmit={saveTemplate}
                        className="flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl dark:bg-slate-900"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                                    {editingTemplate ? `Customize ID Template: ${activeTemplate?.name}` : 'Create Student ID Card Template'}
                                </h2>
                                <p className="hidden text-xs text-slate-500 sm:block">
                                    Customize orientation, color palette, visible fields, and preview updates immediately on the right.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setStudioOpen(false)}
                                className="shrink-0 rounded-lg border border-slate-300 p-1.5 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                aria-label="Close ID template studio"
                            >
                                <AppIcon name="close" className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex border-b border-slate-200 bg-slate-50 px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-slate-950/60">
                            <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setIdStudioMobileTab('edit')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        idStudioMobileTab === 'edit'
                                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Settings
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIdStudioMobileTab('preview')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        idStudioMobileTab === 'preview'
                                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Live Preview
                                </button>
                            </div>
                        </div>

                        <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
                            <div
                                className={`space-y-4 border-b border-slate-200 p-4 sm:p-5 lg:col-span-6 lg:block lg:border-r lg:border-b-0 dark:border-slate-800 ${
                                    idStudioMobileTab === 'edit' ? 'block' : 'hidden'
                                }`}
                            >
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Template Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={tplForm.data.name}
                                            onChange={(e) => tplForm.setData('name', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Visual Style</label>
                                        <select
                                            value={tplForm.data.style}
                                            onChange={(e) => {
                                                const nextStyle = e.target.value as IdCardTemplateConfig['style'];
                                                tplForm.setData((prev) => ({
                                                    ...prev,
                                                    style: nextStyle,
                                                    orientation: nextStyle === 'landscape_smart' ? 'landscape' : prev.orientation,
                                                }));
                                            }}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="classic_vertical">Classic Vertical CR80</option>
                                            <option value="modern_lanyard">Modern Lanyard Curve</option>
                                            <option value="landscape_smart">Landscape Smart Card</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Orientation</label>
                                        <select
                                            value={tplForm.data.orientation}
                                            onChange={(e) => tplForm.setData('orientation', e.target.value as IdCardTemplateConfig['orientation'])}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="portrait">Portrait (Vertical)</option>
                                            <option value="landscape">Landscape (Horizontal)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Cards Per Row</label>
                                        <select
                                            value={tplForm.data.cards_per_row}
                                            onChange={(e) => tplForm.setData('cards_per_row', Number(e.target.value))}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value={2}>2 Cards per Row</option>
                                            <option value={3}>3 Cards per Row (CR80 Standard)</option>
                                            <option value={4}>4 Cards per Row (Compact)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Header Title (EN)</label>
                                        <input
                                            type="text"
                                            required
                                            value={tplForm.data.header_title_en}
                                            onChange={(e) => tplForm.setData('header_title_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Header Title (বাংলা)</label>
                                        <input
                                            type="text"
                                            required
                                            value={tplForm.data.header_title_bn}
                                            onChange={(e) => tplForm.setData('header_title_bn', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Sub-header / Badge</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.sub_header_en}
                                            onChange={(e) => tplForm.setData('sub_header_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Accent Color</label>
                                        <input
                                            type="color"
                                            value={tplForm.data.accent_color}
                                            onChange={(e) => tplForm.setData('accent_color', e.target.value)}
                                            className="mt-1 h-9 w-full cursor-pointer rounded-md border border-slate-300 p-1"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Validity Text</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.valid_until_label}
                                            onChange={(e) => tplForm.setData('valid_until_label', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Authority Label (EN)</label>
                                        <input
                                            type="text"
                                            required
                                            value={tplForm.data.authority_label_en}
                                            onChange={(e) => tplForm.setData('authority_label_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-3 dark:text-slate-200">
                                    {[
                                        ['show_photo', 'Student Photo'],
                                        ['show_blood_group', 'Blood Group'],
                                        ['show_father_name', "Father's Name"],
                                        ['show_guardian_phone', 'Guardian Phone'],
                                        ['show_dob', 'Date of Birth'],
                                        ['show_address', 'Address'],
                                        ['show_qr_code', 'ID Barcode Strip'],
                                        ['show_watermark', 'School Watermark'],
                                        ['is_default', 'Set as Default'],
                                    ].map(([field, label]) => (
                                        <label key={field} className="flex items-center gap-2 rounded border border-slate-200 p-2 dark:border-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(tplForm.data[field as keyof typeof tplForm.data])}
                                                onChange={(e) => tplForm.setData(field as keyof typeof tplForm.data, e.target.checked as never)}
                                            />
                                            <span>{label}</span>
                                        </label>
                                    ))}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Footer / Lost &amp; Found Notice</label>
                                    <textarea
                                        rows={2}
                                        value={tplForm.data.back_notice_en}
                                        onChange={(e) => tplForm.setData('back_notice_en', e.target.value)}
                                        className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                    />
                                </div>
                            </div>

                            <div
                                className={`flex flex-col items-center justify-center bg-slate-100 p-4 sm:p-6 lg:col-span-6 lg:flex dark:bg-slate-950 ${
                                    idStudioMobileTab === 'preview' ? 'flex' : 'hidden'
                                }`}
                            >
                                <div className="mb-3 w-full text-center text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                                    Live ID Card Studio Preview
                                </div>
                                <IdCardSheet
                                    school={effectiveSchool}
                                    template={tplForm.data}
                                    student={previewCardStudent}
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setStudioOpen(false)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={tplForm.processing}
                                className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                            >
                                {tplForm.processing ? 'Saving…' : 'Save ID Template'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {certPreviewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Certificate Preview — {certPreviewModal.student.name_en}
                                </h2>
                                <select
                                    aria-label="Certificate Type"
                                    value={certPreviewModal.type}
                                    onChange={(e) =>
                                        setCertPreviewModal((prev) =>
                                            prev ? { ...prev, type: e.target.value as 'tc' | 'testimonial' | 'studentship' } : null,
                                        )
                                    }
                                    className="h-8 max-w-full rounded-md border border-slate-300 px-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
                                >
                                    <option value="testimonial">Testimonial / Character Certificate</option>
                                    <option value="studentship">Studentship Certificate</option>
                                    <option value="tc">Transfer Certificate (TC / ছাড়পত্র)</option>
                                </select>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/admin/certificates/students/${certPreviewModal.student.id}/print?type=${certPreviewModal.type}${certTemplateId ? `&template_id=${certTemplateId}` : ''}`}
                                    className="rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5"
                                >
                                    Print / Save Certificate
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setCertPreviewModal(null)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-6 dark:bg-slate-950">
                            <CertificateSheet
                                school={effectiveSchool}
                                template={effectiveCertTemplate}
                                type={certPreviewModal.type}
                                serialNo={`${certPreviewModal.type.toUpperCase()}-2026-${String(certPreviewModal.student.id).padStart(4, '0')}`}
                                issueDate={new Date().toISOString().slice(0, 10)}
                                student={certPreviewModal.student as CertificateStudentData}
                            />
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={certStudioOpen}
                documentType="certificate"
                editingTemplate={editingCertTpl}
                onClose={() => setCertStudioOpen(false)}
                renderPreview={(draft) => (
                    <CertificateSheet
                        school={effectiveSchool}
                        template={draft}
                        type="testimonial"
                        serialNo="TESTIMONIAL-2026-0001"
                        issueDate={new Date().toISOString().slice(0, 10)}
                        student={previewCardStudent as CertificateStudentData}
                    />
                )}
            />
        </DashboardLayout>
    );
}
