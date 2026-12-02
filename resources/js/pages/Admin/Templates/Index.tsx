import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { CertificateSheet } from '@/components/CertificateSheet';
import { ClassRoutineSheet } from '@/components/ClassRoutineSheet';
import type { SchoolInfo } from '@/components/DocumentBranding';
import { DocumentTemplateStudioModal } from '@/components/DocumentTemplateStudioModal';
import {
    DOCUMENT_TYPE_LABELS,
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
    type DocumentType,
} from '@/components/DocumentTemplateTypes';
import { QuestionPaperSheet } from '@/components/QuestionPaperSheet';
import { SeatPlanSheet } from '@/components/SeatPlanSheet';
import { TranscriptSheet } from '@/components/TranscriptSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    school?: SchoolInfo;
    templatesByType: Record<DocumentType, DocumentTemplate[]>;
    counts: { admit_card: number; id_card: number; fee_receipt: number };
    sidebar: SidebarConfig;
}

const DOC_TYPES: DocumentType[] = [
    'certificate',
    'transcript',
    'question_paper',
    'seat_plan',
    'class_routine',
];

function renderTypePreview(type: DocumentType, school: SchoolInfo, template: DocumentTemplateConfig) {
    if (type === 'certificate') {
        return (
            <CertificateSheet
                school={school}
                template={template}
                type="testimonial"
                serialNo="TESTIMONIAL-2026-0001"
                issueDate="2026-06-15"
                student={{
                    student_uid: 'STU-2026-0001',
                    name_en: 'Nusrat Jahan',
                    name_bn: 'নুসরাত জাহান',
                    father_name_en: 'Md. Shahidul Islam',
                    mother_name_en: 'Begum Rokeya',
                    date_of_birth: '2010-08-12',
                    roll_number: '04',
                    board_roll: '112233',
                    board_registration_no: '2026998877',
                    class_level: 'Class 10',
                    section_name: 'A',
                    session_name: '2026',
                    permanent_address: 'Dhaka, Bangladesh',
                }}
            />
        );
    }

    if (type === 'transcript') {
        return (
            <TranscriptSheet
                template={template}
                report={{
                    institution: school,
                    exam: {
                        id: 1,
                        name_en: 'Half Yearly Examination 2026',
                        name_bn: 'অর্ধ-বার্ষিক পরীক্ষা ২০২৬',
                        exam_type: 'half_yearly',
                        session_name: '2026',
                    },
                    student: {
                        id: 1,
                        name_en: 'Tariqul Islam',
                        name_bn: 'তারিকুল ইসলাম',
                        roll_number: '07',
                        class_label: 'Class 9 - A',
                        father_name: 'Md. Abdul Hakim',
                        mother_name: 'Nasima Akter',
                    },
                    subjects: [
                        {
                            subject_id: 1,
                            subject_en: 'Bangla 1st Paper',
                            subject_bn: 'বাংলা ১ম পত্র',
                            full_marks: 100,
                            pass_marks: 33,
                            written_marks: 60,
                            mcq_marks: 25,
                            practical_marks: null,
                            total: 85,
                            grade: 'A+',
                            point: 5.0,
                            passed: true,
                            is_absent: false,
                        },
                        {
                            subject_id: 2,
                            subject_en: 'Mathematics',
                            subject_bn: 'গণিত',
                            full_marks: 100,
                            pass_marks: 33,
                            written_marks: 55,
                            mcq_marks: 22,
                            practical_marks: null,
                            total: 77,
                            grade: 'A',
                            point: 4.0,
                            passed: true,
                            is_absent: false,
                        },
                    ],
                    summary: {
                        gpa: 4.5,
                        grade: 'A',
                        passed: true,
                        total: 162,
                        full_total: 200,
                        subject_count: 2,
                        failed_count: 0,
                        has_marks: true,
                    },
                }}
            />
        );
    }

    if (type === 'question_paper') {
        return (
            <QuestionPaperSheet
                school={school}
                template={template}
                paper={{
                    id: 1,
                    title_en: 'Annual Examination — Mathematics',
                    title_bn: 'বার্ষিক পরীক্ষা — গণিত',
                    language: 'bn',
                    term_label: 'Annual Examination 2026',
                    exam_name_en: 'Annual Examination',
                    exam_name_bn: 'বার্ষিক পরীক্ষা',
                    session_name: '2026',
                    subject_name_en: 'Mathematics',
                    subject_name_bn: 'গণিত',
                    subject_code: '109',
                    class_label: 'Class 9 - A',
                    time_allowed_minutes: 150,
                    full_marks: 100,
                    pass_marks: 33,
                    instructions_en: 'Answer any 5 Creative Questions (CQ).',
                    instructions_bn: 'যেকোনো ৫টি সৃজনশীল প্রশ্নের উত্তর দাও।',
                    status: 'approved',
                    print_layout: 'single',
                    items: [
                        {
                            id: 1,
                            sort_order: 1,
                            section_label: 'Part A — Creative Questions (সৃজনশীল)',
                            question_type: 'cq',
                            marks: 10,
                            stem_text: 'Given x + 1/x = 5, answer the questions below:',
                            sub_questions: [
                                { label: 'ক', text: 'Find the value of x² + 1/x².', marks: 2 },
                                { label: 'খ', text: 'Determine x³ + 1/x³.', marks: 4 },
                                { label: 'গ', text: 'Prove x⁵ + 1/x⁵ = 2525.', marks: 4 },
                            ],
                            options: {},
                            correct_answer: null,
                        },
                    ],
                }}
            />
        );
    }

    if (type === 'seat_plan') {
        return (
            <SeatPlanSheet
                school={school}
                exam={{ id: 1, name_en: 'Half Yearly Examination 2026', name_bn: 'অর্ধ-বার্ষিক পরীক্ষা ২০২৬' }}
                template={template}
                students={[
                    { id: 1, roll_number: '01', name_en: 'Ariful Islam', name_bn: 'আরিফুল ইসলাম', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-01 (Left)' },
                    { id: 2, roll_number: '02', name_en: 'Sadia Akter', name_bn: 'সাদিয়া আক্তার', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-01 (Right)' },
                    { id: 3, roll_number: '03', name_en: 'Tanvir Hasan', name_bn: 'তানভীর হাসান', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-02 (Left)' },
                ]}
            />
        );
    }

    return (
        <ClassRoutineSheet
            school={school}
            template={template}
            titleLabel="Weekly Class Routine — Class 9 (A)"
            subtitleLabel="Room: 204 • Shift: Morning"
            weekDays={['sunday', 'monday', 'tuesday']}
            routines={[
                {
                    id: 1,
                    day_of_week: 'sunday',
                    period_number: 1,
                    start_time: '09:00',
                    end_time: '09:45',
                    subject_name: 'Bangla',
                    subject_name_bn: 'বাংলা',
                    teacher_name: 'Farhana Yasmin',
                    room_number: '204',
                    is_break: false,
                    break_label: null,
                },
                {
                    id: 2,
                    day_of_week: 'sunday',
                    period_number: 2,
                    start_time: '09:45',
                    end_time: '10:30',
                    subject_name: 'Mathematics',
                    subject_name_bn: 'গণিত',
                    teacher_name: 'Rahman Sir',
                    room_number: '204',
                    is_break: false,
                    break_label: null,
                },
            ]}
        />
    );
}

export default function TemplatesHub({ school, templatesByType, counts, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { flash?: { message?: string }; school?: SchoolInfo };
    const flash = pageProps.flash?.message;
    const effectiveSchool: SchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [activeType, setActiveType] = useState<DocumentType>('certificate');
    const [studioOpen, setStudioOpen] = useState(false);
    const [editingTpl, setEditingTpl] = useState<DocumentTemplate | null>(null);
    const [previewTpl, setPreviewTpl] = useState<DocumentTemplateConfig | null>(null);

    const list = templatesByType[activeType] ?? [];

    return (
        <DashboardLayout>
            <Head title="Print & Document Template Studio" />

            <div className="space-y-6">
                <header className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Print &amp; Export Customization
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Document Templates &amp; Live Studios (প্রিন্ট টেমপ্লেট স্টুডিও)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Customize and preview official templates across certificates, transcripts/PDFs, question papers, seat plans, routines, admit cards, ID cards, and receipts.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingTpl(null);
                            setStudioOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                    >
                        <AppIcon name="plus" className="h-4 w-4" />
                        New {DOCUMENT_TYPE_LABELS[activeType].label.split('(')[0].trim()} Template
                    </button>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                {/* Dedicated Card Studios Quick Links */}
                <section className="grid gap-4 sm:grid-cols-3">
                    {[
                        {
                            title: 'Admit Card Templates',
                            bn: 'প্রবেশপত্র স্টুডিও',
                            count: counts.admit_card,
                            href: '/admin/admit-cards',
                        },
                        {
                            title: 'Student ID Card Templates',
                            bn: 'আইডি কার্ড স্টুডিও',
                            count: counts.id_card,
                            href: '/admin/certificates',
                        },
                        {
                            title: 'Fee Receipt Templates',
                            bn: 'রসিদ টেমপ্লেট স্টুডিও',
                            count: counts.fee_receipt,
                            href: '/admin/fees/invoices',
                        },
                    ].map((card) => (
                        <Link
                            key={card.href}
                            href={card.href}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-accent-400 dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div>
                                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{card.title}</div>
                                <div className="text-xs text-slate-500">
                                    {card.bn} • {card.count} active template(s)
                                </div>
                            </div>
                            <span className="text-xs font-semibold text-accent-600">Open Studio →</span>
                        </Link>
                    ))}
                </section>

                {/* Document Template Type Tabs */}
                <div className="flex flex-wrap gap-2">
                    {DOC_TYPES.map((type) => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setActiveType(type)}
                            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                activeType === type
                                    ? 'bg-accent-600 text-white shadow-sm'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                        >
                            {DOCUMENT_TYPE_LABELS[type].label}
                        </button>
                    ))}
                </div>

                {/* Template Cards Grid */}
                <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {list.map((tpl) => (
                        <div
                            key={tpl.id}
                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-3.5 w-3.5 shrink-0 rounded-full"
                                            style={{ backgroundColor: tpl.accent_color }}
                                        />
                                        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                            {tpl.name}
                                        </h2>
                                    </div>
                                    {tpl.is_default && (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                            Default
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1.5 text-xs text-slate-500 capitalize">
                                    Style: {tpl.style} • {tpl.header_title_en}
                                </p>
                                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-slate-600 dark:text-slate-400">
                                    {tpl.show_logo && <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">Logo</span>}
                                    {tpl.show_watermark && <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">Watermark</span>}
                                    {tpl.show_seal && <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">Seal</span>}
                                    {tpl.show_bilingual && <span className="rounded bg-slate-100 px-1.5 py-0.5 dark:bg-slate-800">EN/BN</span>}
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setPreviewTpl(tpl)}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <AppIcon name="eye" className="h-3.5 w-3.5" />
                                    Preview
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingTpl(tpl);
                                        setStudioOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-md bg-accent-50 px-2.5 py-1 text-xs font-semibold text-accent-700 hover:bg-accent-100"
                                >
                                    Customize
                                </button>
                                {list.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => router.delete(`/admin/document-templates/${tpl.id}`, { preserveScroll: true })}
                                        className="ml-auto text-xs font-medium text-rose-600 hover:underline"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </section>
            </div>

            {previewTpl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <h2 className="min-w-0 truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                Live Template Preview — {previewTpl.name || DOCUMENT_TYPE_LABELS[activeType].label}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setPreviewTpl(null)}
                                className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                                Close
                            </button>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            {renderTypePreview(activeType, effectiveSchool, previewTpl)}
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={studioOpen}
                documentType={activeType}
                editingTemplate={editingTpl}
                onClose={() => setStudioOpen(false)}
                renderPreview={(draft) => renderTypePreview(activeType, effectiveSchool, draft ?? FALLBACK_DOCUMENT_TEMPLATES[activeType])}
            />
        </DashboardLayout>
    );
}
