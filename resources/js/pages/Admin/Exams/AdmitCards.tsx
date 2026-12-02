import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import {
    AdmitCardSheet,
    type AdmitCardData,
    type AdmitExamInfo,
    type AdmitScheduleItem,
    type AdmitSchoolInfo,
    type AdmitTemplateConfig,
} from '@/components/AdmitCardSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

export interface AdmitTemplate extends AdmitTemplateConfig {
    id: number;
    name: string;
    paper_size: 'A4' | 'Letter';
    require_fee_clearance: boolean;
    is_default: boolean;
}

interface StudentItem {
    id: number;
    student_id?: number;
    serial_no?: string;
    name_en: string;
    name_bn?: string | null;
    father_name_en?: string | null;
    father_name_bn?: string | null;
    mother_name_en?: string | null;
    mother_name_bn?: string | null;
    date_of_birth?: string | null;
    gender?: string | null;
    roll_number: string;
    board_roll?: string | null;
    board_registration_no?: string | null;
    student_uid?: string | null;
    photo_url?: string | null;
    class_level?: string | null;
    section_name?: string | null;
    version?: string | null;
    group_stream?: string | null;
    shift?: string | null;
    room_number?: string | null;
    class_teacher_name_en?: string | null;
    class_teacher_name_bn?: string | null;
    session_name?: string | null;
    due_balance: number;
    fee_cleared: boolean;
}

interface Props {
    school?: AdmitSchoolInfo;
    exams: Array<AdmitExamInfo & { id: number; exam_type: string; start_date: string | null }>;
    classes: Array<{ id: number; label: string }>;
    templates: AdmitTemplate[];
    students: StudentItem[];
    schedules?: AdmitScheduleItem[];
    scheduleCount: number;
    filters: { exam_id: number | null; class_id: number | null; template_id: number | null };
    sidebar: SidebarConfig;
}

const FALLBACK_TEMPLATE: AdmitTemplateConfig = {
    name: 'Bangladesh Classic Board Admit Card',
    style: 'classic_board',
    header_title_en: 'ADMIT CARD',
    header_title_bn: 'প্রবেশপত্র',
    sub_header_en: 'Office of the Controller of Examinations',
    sub_header_bn: 'পরীক্ষা নিয়ন্ত্রকের কার্যালয়',
    accent_color: '#1e3a8a',
    paper_size: 'A4',
    cards_per_page: 1,
    show_photo: true,
    show_schedule: true,
    show_seat_plan: true,
    show_fee_clearance: true,
    require_fee_clearance: false,
    show_watermark: true,
    instructions_en: '1. Bring this Admit Card to every examination.\n2. Enter the exam hall 15 minutes before commencement.',
    instructions_bn: '১. পরীক্ষার প্রতিটি দিনে এই প্রবেশপত্র অবশ্যই সঙ্গে আনতে হবে।\n২. পরীক্ষা শুরুর অন্তত ১৫ মিনিট পূর্বে কক্ষে প্রবেশ করতে হবে।',
    controller_title_en: 'Headmaster / Principal',
    controller_title_bn: 'প্রধান শিক্ষক / অধ্যক্ষ',
    class_teacher_label_en: 'Class Teacher',
    class_teacher_label_bn: 'শ্রেণি শিক্ষক',
};

const SAMPLE_SCHEDULES: AdmitScheduleItem[] = [
    {
        id: 1,
        exam_date: '2026-11-15',
        start_time: '10:00',
        end_time: '13:00',
        subject_name: 'Bangla 1st Paper',
        subject_name_bn: 'বাংলা ১ম পত্র',
        subject_code: '101',
        room_number: 'Hall-A',
        seat_range: 'Roll 01 - 40',
    },
    {
        id: 2,
        exam_date: '2026-11-17',
        start_time: '10:00',
        end_time: '13:00',
        subject_name: 'Mathematics',
        subject_name_bn: 'গণিত',
        subject_code: '109',
        room_number: 'Hall-A',
        seat_range: 'Roll 01 - 40',
    },
];

export default function AdmitCards({
    school,
    exams,
    classes,
    templates,
    students,
    schedules = [],
    scheduleCount,
    filters,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { flash?: { message?: string }; school?: AdmitSchoolInfo };
    const flash = pageProps.flash?.message;
    const effectiveSchool: AdmitSchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };
    const [examId, setExamId] = useState(filters.exam_id ? String(filters.exam_id) : '');
    const [classId, setClassId] = useState(filters.class_id ? String(filters.class_id) : '');
    const [templateId, setTemplateId] = useState(filters.template_id ? String(filters.template_id) : templates[0]?.id ? String(templates[0].id) : '');

    const activeTemplate = templates.find((t) => String(t.id) === String(templateId)) ?? templates[0];
    const effectiveTemplate: AdmitTemplateConfig = activeTemplate ?? FALLBACK_TEMPLATE;

    const selectedExam: AdmitExamInfo =
        exams.find((e) => String(e.id) === String(examId)) ??
        exams[0] ?? {
            id: 0,
            name_en: 'Annual Examination 2026',
            name_bn: 'বার্ষিক পরীক্ষা ২০২৬',
            exam_type: 'final',
            session_name: '2026',
        };

    const selectedClassLabel = classes.find((c) => String(c.id) === String(classId))?.label;

    const [showInlinePreview, setShowInlinePreview] = useState(true);
    const [previewStudentId, setPreviewStudentId] = useState(students[0]?.id ? String(students[0].id) : '');
    const [previewModalStudent, setPreviewModalStudent] = useState<StudentItem | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(false);
    const [studioMobileTab, setStudioMobileTab] = useState<'edit' | 'preview'>('edit');

    useEffect(() => {
        setPreviewStudentId((current) => {
            if (current && students.some((s) => String(s.id) === current)) {
                return current;
            }
            return students[0]?.id ? String(students[0].id) : '';
        });
    }, [students]);

    const selectedPreviewStudent = students.find((s) => String(s.id) === previewStudentId) ?? students[0] ?? null;

    function buildPreviewCard(student: StudentItem | null, useSampleFallback = false): AdmitCardData {
        if (!student) {
            return {
                serial_no: 'ADM-2026-00-0001',
                student_id: 0,
                student_uid: 'STU-2026-0001',
                name_en: 'Tanvir Ahmed (Sample Preview)',
                name_bn: 'তানভীর আহমেদ',
                father_name_en: 'Md. Rafiqul Islam',
                mother_name_en: 'Salma Begum',
                date_of_birth: '2011-05-14',
                gender: 'Male',
                roll_number: '01',
                board_roll: '104521',
                board_registration_no: '2026123456',
                photo_url: null,
                class_level: selectedClassLabel ?? 'Class 9',
                section_name: 'A',
                version: 'Bangla',
                group_stream: 'Science',
                shift: 'morning',
                room_number: schedules[0]?.room_number ?? 'Hall-01',
                session_name: selectedExam.session_name ?? '2026',
                due_balance: 0,
                fee_cleared: true,
                schedules: useSampleFallback && schedules.length === 0 ? SAMPLE_SCHEDULES : schedules,
            };
        }

        return {
            serial_no: student.serial_no ?? `ADM-${selectedExam.id ?? '0'}-${String(student.id).padStart(4, '0')}`,
            student_id: student.student_id ?? student.id,
            student_uid: student.student_uid || `STU-${student.id}`,
            name_en: student.name_en,
            name_bn: student.name_bn ?? null,
            father_name_en: student.father_name_en ?? null,
            father_name_bn: student.father_name_bn ?? null,
            mother_name_en: student.mother_name_en ?? null,
            mother_name_bn: student.mother_name_bn ?? null,
            date_of_birth: student.date_of_birth ?? null,
            gender: student.gender ?? null,
            roll_number: student.roll_number,
            board_roll: student.board_roll ?? null,
            board_registration_no: student.board_registration_no ?? null,
            photo_url: student.photo_url ?? null,
            class_level: student.class_level ?? selectedClassLabel ?? 'Class',
            section_name: student.section_name ?? 'A',
            version: student.version ?? null,
            group_stream: student.group_stream ?? null,
            shift: student.shift ?? null,
            room_number: student.room_number ?? schedules[0]?.room_number ?? null,
            class_teacher_name_en: student.class_teacher_name_en ?? null,
            class_teacher_name_bn: student.class_teacher_name_bn ?? null,
            session_name: student.session_name ?? selectedExam.session_name ?? null,
            due_balance: student.due_balance,
            fee_cleared: student.fee_cleared,
            schedules,
        };
    }

    const inlinePreviewCard = buildPreviewCard(selectedPreviewStudent, true);

    const tplForm = useForm({
        name: activeTemplate?.name ?? 'Bangladesh Classic Board Admit Card',
        style: activeTemplate?.style ?? ('classic_board' as AdmitTemplate['style']),
        header_title_en: activeTemplate?.header_title_en ?? 'ADMIT CARD',
        header_title_bn: activeTemplate?.header_title_bn ?? 'প্রবেশপত্র',
        sub_header_en: activeTemplate?.sub_header_en ?? 'Office of the Controller of Examinations',
        sub_header_bn: activeTemplate?.sub_header_bn ?? 'পরীক্ষা নিয়ন্ত্রকের কার্যালয়',
        accent_color: activeTemplate?.accent_color ?? '#1e3a8a',
        paper_size: activeTemplate?.paper_size ?? ('A4' as 'A4' | 'Letter'),
        cards_per_page: activeTemplate?.cards_per_page ?? 1,
        show_photo: activeTemplate?.show_photo ?? true,
        show_schedule: activeTemplate?.show_schedule ?? true,
        show_seat_plan: activeTemplate?.show_seat_plan ?? true,
        show_fee_clearance: activeTemplate?.show_fee_clearance ?? true,
        require_fee_clearance: activeTemplate?.require_fee_clearance ?? false,
        show_watermark: activeTemplate?.show_watermark ?? true,
        instructions_en: activeTemplate?.instructions_en ?? '',
        instructions_bn: activeTemplate?.instructions_bn ?? '',
        controller_title_en: activeTemplate?.controller_title_en ?? 'Headmaster / Principal',
        controller_title_bn: activeTemplate?.controller_title_bn ?? 'প্রধান শিক্ষক / অধ্যক্ষ',
        class_teacher_label_en: activeTemplate?.class_teacher_label_en ?? 'Class Teacher',
        class_teacher_label_bn: activeTemplate?.class_teacher_label_bn ?? 'শ্রেণি শিক্ষক',
        is_default: activeTemplate?.is_default ?? true,
    });

    function loadSelection(nextExam = examId, nextClass = classId, nextTemplate = templateId) {
        router.get(
            '/admin/admit-cards',
            { exam_id: nextExam || undefined, class_id: nextClass || undefined, template_id: nextTemplate || undefined },
            { preserveState: false },
        );
    }

    function openTemplateModal(createNew = false) {
        if (createNew) {
            setEditingTemplate(false);
            tplForm.setData({
                ...tplForm.data,
                name: 'Compact 2-Per-Page Exam Admit Card',
                style: 'compact_dual',
                cards_per_page: 2,
                accent_color: '#0f766e',
                is_default: false,
            });
        } else if (activeTemplate) {
            setEditingTemplate(true);
            tplForm.setData({
                name: activeTemplate.name,
                style: activeTemplate.style,
                header_title_en: activeTemplate.header_title_en,
                header_title_bn: activeTemplate.header_title_bn,
                sub_header_en: activeTemplate.sub_header_en ?? '',
                sub_header_bn: activeTemplate.sub_header_bn ?? '',
                accent_color: activeTemplate.accent_color,
                paper_size: activeTemplate.paper_size,
                cards_per_page: activeTemplate.cards_per_page,
                show_photo: activeTemplate.show_photo,
                show_schedule: activeTemplate.show_schedule,
                show_seat_plan: activeTemplate.show_seat_plan,
                show_fee_clearance: activeTemplate.show_fee_clearance,
                require_fee_clearance: activeTemplate.require_fee_clearance,
                show_watermark: activeTemplate.show_watermark,
                instructions_en: activeTemplate.instructions_en ?? '',
                instructions_bn: activeTemplate.instructions_bn ?? '',
                controller_title_en: activeTemplate.controller_title_en,
                controller_title_bn: activeTemplate.controller_title_bn,
                class_teacher_label_en: activeTemplate.class_teacher_label_en,
                class_teacher_label_bn: activeTemplate.class_teacher_label_bn,
                is_default: activeTemplate.is_default,
            });
        }
        setModalOpen(true);
    }

    function saveTemplate(e: React.FormEvent) {
        e.preventDefault();
        if (editingTemplate && activeTemplate) {
            tplForm.put(`/admin/admit-cards/templates/${activeTemplate.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            tplForm.post('/admin/admit-cards/templates', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    }

    return (
        <DashboardLayout>
            <Head title="Admit Card Studio & Templates" />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Examination Administration
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Admit Card Generator &amp; Templates (প্রবেশপত্র)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Customize official board-style bilingual templates, preview live cards, and bulk-print admit cards by class.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => openTemplateModal(false)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-4 w-4" />
                            Customize Active Template
                        </button>
                        <button
                            type="button"
                            onClick={() => openTemplateModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="plus" className="h-4 w-4" />
                            New Template
                        </button>
                        {examId && classId && students.length > 0 && (
                            <Link
                                href={`/admin/admit-cards/print?exam_id=${examId}&class_id=${classId}&template_id=${templateId}`}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700"
                            >
                                <AppIcon name="download" className="h-4 w-4" />
                                Print All ({students.length}) Admit Cards
                            </Link>
                        )}
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <label className="block text-xs font-medium text-slate-500">1. Select Examination</label>
                        <select
                            value={examId}
                            onChange={(e) => {
                                setExamId(e.target.value);
                                loadSelection(e.target.value, classId, templateId);
                            }}
                            className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            {exams.map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                    {ex.name_en}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">2. Select Class &amp; Section</label>
                        <select
                            value={classId}
                            onChange={(e) => {
                                setClassId(e.target.value);
                                loadSelection(examId, e.target.value, templateId);
                            }}
                            className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">3. Admit Card Template</label>
                        <select
                            value={templateId}
                            onChange={(e) => {
                                setTemplateId(e.target.value);
                                loadSelection(examId, classId, e.target.value);
                            }}
                            className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            {templates.map((tpl) => (
                                <option key={tpl.id} value={tpl.id}>
                                    {tpl.name} ({tpl.cards_per_page}/page){tpl.is_default ? ' ★ Default' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                    <span>
                        Scheduled subjects linked to this class &amp; exam: <strong>{scheduleCount}</strong>{' '}
                        {scheduleCount === 0 && (
                            <Link href={`/admin/exams/schedules?exam_id=${examId}&class_id=${classId}`} className="ml-1 font-semibold text-accent-600 underline">
                                Add exam routine slots →
                            </Link>
                        )}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                        <span>
                            Template style: <strong className="capitalize">{effectiveTemplate.style.replace('_', ' ')}</strong> • Accent{' '}
                            <span className="inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: effectiveTemplate.accent_color }} />
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowInlinePreview((prev) => !prev)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name={showInlinePreview ? 'eye-off' : 'eye'} className="h-3.5 w-3.5" />
                            {showInlinePreview ? 'Hide Live Preview' : 'Show Live Preview'}
                        </button>
                    </div>
                </div>

                {showInlinePreview && (
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                        Live Admit Card Preview (প্রবেশপত্র প্রিভিউ)
                                    </h2>
                                    {students.length === 0 ? (
                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                            Sample Data Preview
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                            Actual Student Preview
                                        </span>
                                    )}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Exact replica of the printed {effectiveTemplate.paper_size || 'A4'} sheet ({effectiveTemplate.cards_per_page}/page layout).
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {students.length > 0 && (
                                    <select
                                        aria-label="Preview Student"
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
                                    <button
                                        type="button"
                                        onClick={() => setPreviewModalStudent(selectedPreviewStudent)}
                                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                    >
                                        <AppIcon name="eye" className="h-3.5 w-3.5" />
                                        Full Preview
                                    </button>
                                )}
                                {selectedPreviewStudent && examId && (
                                    <Link
                                        href={`/admin/admit-cards/print?exam_id=${examId}&student_id=${selectedPreviewStudent.id}&template_id=${templateId}`}
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                                    >
                                        <AppIcon name="download" className="h-3.5 w-3.5" />
                                        Print This Card
                                    </Link>
                                )}
                            </div>
                        </div>
                        <div className="overflow-x-auto bg-slate-100/80 p-3 sm:p-6 dark:bg-slate-950/60">
                            <div className="mx-auto w-full max-w-4xl">
                                <AdmitCardSheet
                                    school={effectiveSchool}
                                    exam={selectedExam}
                                    template={effectiveTemplate}
                                    card={inlinePreviewCard}
                                    compact={effectiveTemplate.cards_per_page === 2}
                                />
                            </div>
                        </div>
                    </section>
                )}

                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                            <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                <tr>
                                    <th className="px-4 py-3">Roll</th>
                                    <th className="px-4 py-3">Student Name</th>
                                    <th className="px-4 py-3">Student ID</th>
                                    <th className="px-4 py-3">Fee Clearance</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {students.map((st) => (
                                    <tr key={st.id}>
                                        <td className="px-4 py-3 font-mono font-semibold">{st.roll_number}</td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900 dark:text-slate-100">{st.name_en}</div>
                                            {st.name_bn && <div className="text-xs text-slate-500">{st.name_bn}</div>}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{st.student_uid || `STU-${st.id}`}</td>
                                        <td className="px-4 py-3">
                                            {st.fee_cleared ? (
                                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                    Cleared (৳0 due)
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                                    ৳{st.due_balance.toLocaleString()} Due
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="inline-flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewModalStudent(st)}
                                                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                                                >
                                                    <AppIcon name="eye" className="h-3.5 w-3.5" />
                                                    Preview
                                                </button>
                                                <Link
                                                    href={`/admin/admit-cards/print?exam_id=${examId}&student_id=${st.id}&template_id=${templateId}`}
                                                    className="inline-flex items-center gap-1 rounded-md bg-accent-50 px-3 py-1.5 text-xs font-semibold text-accent-700 hover:bg-accent-100"
                                                >
                                                    <AppIcon name="download" className="h-3.5 w-3.5" />
                                                    Print Admit Card
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {students.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                                            No active students found in this class.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {previewModalStudent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Admit Card Preview — {previewModalStudent.name_en} (Roll {previewModalStudent.roll_number})
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {selectedExam.name_en} • Template: {effectiveTemplate.name || 'Default'}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {examId && (
                                    <Link
                                        href={`/admin/admit-cards/print?exam_id=${examId}&student_id=${previewModalStudent.id}&template_id=${templateId}`}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5 sm:py-2"
                                    >
                                        <AppIcon name="download" className="h-3.5 w-3.5" />
                                        Print Admit Card
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setPreviewModalStudent(null)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:py-2 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <AppIcon name="close" className="h-3.5 w-3.5" />
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-6 dark:bg-slate-950">
                            <div className="mx-auto w-full max-w-4xl">
                                <AdmitCardSheet
                                    school={effectiveSchool}
                                    exam={selectedExam}
                                    template={effectiveTemplate}
                                    card={buildPreviewCard(previewModalStudent)}
                                    compact={effectiveTemplate.cards_per_page === 2}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4">
                    <form
                        onSubmit={saveTemplate}
                        className="flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-xl dark:bg-slate-900"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                                    {editingTemplate ? `Customize Template: ${activeTemplate?.name}` : 'Create Admit Card Template'}
                                </h2>
                                <p className="hidden text-xs text-slate-500 sm:block">
                                    Adjust template settings on the left and inspect live bilingual rendering on the right.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="shrink-0 rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                                aria-label="Close template studio"
                            >
                                <AppIcon name="close" className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex border-b border-slate-200 bg-slate-50 px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-slate-950/60">
                            <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setStudioMobileTab('edit')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        studioMobileTab === 'edit'
                                            ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                            : 'text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    Settings
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStudioMobileTab('preview')}
                                    className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                        studioMobileTab === 'preview'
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
                                className={`space-y-4 border-b border-slate-200 p-4 sm:p-5 lg:col-span-5 lg:block lg:border-r lg:border-b-0 dark:border-slate-800 ${
                                    studioMobileTab === 'edit' ? 'block' : 'hidden'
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
                                            onChange={(e) => tplForm.setData('style', e.target.value as AdmitTemplate['style'])}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="classic_board">Classic BD Education Board</option>
                                            <option value="modern_institutional">Modern Institutional</option>
                                            <option value="compact_dual">Compact Economy</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Header Title (English)</label>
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
                                        <label className="block text-xs font-medium text-slate-500">Sub-header (English)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.sub_header_en}
                                            onChange={(e) => tplForm.setData('sub_header_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Sub-header (বাংলা)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.sub_header_bn}
                                            onChange={(e) => tplForm.setData('sub_header_bn', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Cards Per A4 Page</label>
                                        <select
                                            value={tplForm.data.cards_per_page}
                                            onChange={(e) => tplForm.setData('cards_per_page', Number(e.target.value))}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value={1}>1 Card per A4 (Full Schedule + Seal)</option>
                                            <option value={2}>2 Cards per A4 (Paper Saver)</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Border Accent Color</label>
                                        <input
                                            type="color"
                                            value={tplForm.data.accent_color}
                                            onChange={(e) => tplForm.setData('accent_color', e.target.value)}
                                            className="mt-1 h-9 w-full cursor-pointer rounded-md border border-slate-300 p-1"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Headmaster / Controller Title (EN)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.controller_title_en}
                                            onChange={(e) => tplForm.setData('controller_title_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">শিরোনাম (বাংলা - প্রধান শিক্ষক)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.controller_title_bn}
                                            onChange={(e) => tplForm.setData('controller_title_bn', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Class Teacher Label (EN)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.class_teacher_label_en}
                                            onChange={(e) => tplForm.setData('class_teacher_label_en', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">শ্রেণি শিক্ষক লেবেল (বাংলা)</label>
                                        <input
                                            type="text"
                                            value={tplForm.data.class_teacher_label_bn}
                                            onChange={(e) => tplForm.setData('class_teacher_label_bn', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-200">
                                    {[
                                        ['show_photo', 'Show Student Photo'],
                                        ['show_schedule', 'Include Exam Schedule'],
                                        ['show_seat_plan', 'Show Room / Seat'],
                                        ['show_fee_clearance', 'Show Fee Clearance Badge'],
                                        ['require_fee_clearance', 'Block Student Print if Unpaid'],
                                        ['show_watermark', 'Show School Watermark'],
                                        ['is_default', 'Set as Default Template'],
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

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Instructions (English)</label>
                                        <textarea
                                            rows={3}
                                            value={tplForm.data.instructions_en}
                                            onChange={(e) => tplForm.setData('instructions_en', e.target.value)}
                                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">পরীক্ষার্থীদের প্রতি নির্দেশাবলি (বাংলা)</label>
                                        <textarea
                                            rows={3}
                                            value={tplForm.data.instructions_bn}
                                            onChange={(e) => tplForm.setData('instructions_bn', e.target.value)}
                                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div
                                className={`min-w-0 bg-slate-100 p-3 sm:p-5 lg:col-span-7 lg:block dark:bg-slate-950 ${
                                    studioMobileTab === 'preview' ? 'block' : 'hidden'
                                }`}
                            >
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                                        Live Studio Preview
                                    </span>
                                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
                                        {tplForm.data.cards_per_page === 2 ? 'Compact 2-Per-Page Mode' : 'Full 1-Per-Page Mode'}
                                    </span>
                                </div>
                                <div className="w-full min-w-0 overflow-x-auto">
                                    <AdmitCardSheet
                                        school={effectiveSchool}
                                        exam={selectedExam}
                                        template={tplForm.data}
                                        card={inlinePreviewCard}
                                        compact={tplForm.data.cards_per_page === 2}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={tplForm.processing}
                                className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                            >
                                {tplForm.processing ? 'Saving…' : 'Save Template'}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </DashboardLayout>
    );
}
