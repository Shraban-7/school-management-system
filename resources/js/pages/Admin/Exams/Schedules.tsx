import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import type { SchoolInfo } from '@/components/DocumentBranding';
import { DocumentTemplateStudioModal } from '@/components/DocumentTemplateStudioModal';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { SeatPlanSheet, type SeatPlanStudentItem } from '@/components/SeatPlanSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface ScheduleRow {
    id: number;
    exam_id: number;
    exam_name: string | null;
    class_id: number;
    class_label: string;
    subject_id: number;
    subject_name: string | null;
    subject_name_bn: string | null;
    subject_code: string | null;
    exam_date: string | null;
    start_time: string;
    end_time: string;
    room_number: string | null;
    seat_range: string | null;
    invigilator_name: string | null;
    instructions: string | null;
}

interface Props {
    school?: SchoolInfo;
    seatPlanTemplates?: DocumentTemplate[];
    seatPlanStudents?: SeatPlanStudentItem[];
    exams: Array<{ id: number; name_en: string; name_bn?: string | null; exam_type: string }>;
    classes: Array<{ id: number; label: string; class_level: string; room_number?: string | null }>;
    subjects: Array<{ id: number; name_en: string; name_bn?: string | null; code?: string | null; class_level: string }>;
    schedules: ScheduleRow[];
    filters: { exam_id?: number | null; class_id?: number | null };
    sidebar: SidebarConfig;
}

const SAMPLE_SEAT_STUDENTS: SeatPlanStudentItem[] = [
    { id: 1, roll_number: '01', name_en: 'Ariful Islam', name_bn: 'আরিফুল ইসলাম', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-01 (Left)' },
    { id: 2, roll_number: '02', name_en: 'Sadia Akter', name_bn: 'সাদিয়া আক্তার', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-01 (Right)' },
    { id: 3, roll_number: '03', name_en: 'Tanvir Hasan', name_bn: 'তানভীর হাসান', class_label: 'Class 9 - A', room_number: 'Hall 01', seat_label: 'B-02 (Left)' },
];

export default function ExamSchedules({
    school,
    seatPlanTemplates = [],
    seatPlanStudents = [],
    exams,
    classes,
    subjects,
    schedules,
    filters,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { flash?: { message?: string }; school?: SchoolInfo };
    const flash = pageProps.flash?.message;
    const effectiveSchool: SchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [seatTplId, setSeatTplId] = useState(seatPlanTemplates[0]?.id ? String(seatPlanTemplates[0].id) : '');
    const activeSeatTemplate = seatPlanTemplates.find((t) => String(t.id) === String(seatTplId)) ?? seatPlanTemplates[0];
    const effectiveSeatTemplate: DocumentTemplateConfig = activeSeatTemplate ?? FALLBACK_DOCUMENT_TEMPLATES.seat_plan;

    const [seatPreviewOpen, setSeatPreviewOpen] = useState(false);
    const [seatStudioOpen, setSeatStudioOpen] = useState(false);
    const [editingSeatTpl, setEditingSeatTpl] = useState<DocumentTemplate | null>(null);

    useEffect(() => {
        if (seatPlanTemplates.length > 0 && !seatPlanTemplates.some((t) => String(t.id) === String(seatTplId))) {
            setSeatTplId(String(seatPlanTemplates[0].id));
        }
    }, [seatPlanTemplates, seatTplId]);

    const selectedExamObj = exams.find((e) => String(e.id) === String(filters.exam_id)) ?? exams[0] ?? null;
    const previewSeatRows = seatPlanStudents.length > 0 ? seatPlanStudents : SAMPLE_SEAT_STUDENTS;

    const form = useForm({
        exam_id: filters.exam_id ? String(filters.exam_id) : exams[0]?.id ? String(exams[0].id) : '',
        class_id: filters.class_id ? String(filters.class_id) : classes[0]?.id ? String(classes[0].id) : '',
        subject_id: '',
        exam_date: new Date().toISOString().slice(0, 10),
        start_time: '10:00',
        end_time: '13:00',
        room_number: '',
        seat_range: '',
        invigilator_name: '',
        instructions: '',
    });

    const selectedClass = classes.find((c) => String(c.id) === String(form.data.class_id));
    const filteredSubjects = selectedClass
        ? subjects.filter((s) => s.class_level === selectedClass.class_level)
        : subjects;

    function applyFilter(examId: string, classId: string) {
        router.get(
            '/admin/exams/schedules',
            {
                exam_id: examId || undefined,
                class_id: classId || undefined,
            },
            { preserveState: false },
        );
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/admin/exams/schedules', {
            preserveScroll: true,
        });
    }

    return (
        <DashboardLayout>
            <Head title="Exam Schedule & Seat Plan" />

            <div className="space-y-6">
                <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Examination Control
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Exam Routine & Seat Plan
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Set examination dates, timings, hall numbers, and roll seat ranges for admit cards.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {seatPlanTemplates.length > 0 && (
                            <select
                                aria-label="Seat Plan Template"
                                value={seatTplId}
                                onChange={(e) => setSeatTplId(e.target.value)}
                                className="h-9 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                {seatPlanTemplates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                        {tpl.name} ({tpl.cards_per_row}/row){tpl.is_default ? ' ★' : ''}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                setEditingSeatTpl(activeSeatTemplate ?? null);
                                setSeatStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-3.5 w-3.5" />
                            Seat Plan Template
                        </button>
                        <button
                            type="button"
                            onClick={() => setSeatPreviewOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="eye" className="h-3.5 w-3.5" />
                            Preview Seat Plan
                        </button>
                        <Link
                            href={`/admin/exams/seat-plan?exam_id=${filters.exam_id || ''}&class_id=${filters.class_id || ''}${seatTplId ? `&template_id=${seatTplId}` : ''}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="grid" className="h-4 w-4" />
                            Print Hall Seat Plan
                        </Link>
                        <Link
                            href={`/admin/admit-cards?exam_id=${filters.exam_id || ''}&class_id=${filters.class_id || ''}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                        >
                            <AppIcon name="graduation-cap" className="h-4 w-4" />
                            Generate Admit Cards
                        </Link>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash}
                    </div>
                )}

                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        <div className="min-w-0 flex-1 sm:min-w-[200px]">
                            <label className="block text-xs font-medium text-slate-500">Filter by Exam</label>
                            <select
                                value={filters.exam_id ?? ''}
                                onChange={(e) => applyFilter(e.target.value, String(filters.class_id ?? ''))}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="">All Exams</option>
                                {exams.map((ex) => (
                                    <option key={ex.id} value={ex.id}>
                                        {ex.name_en} ({ex.exam_type})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="min-w-0 flex-1 sm:min-w-[200px]">
                            <label className="block text-xs font-medium text-slate-500">Filter by Class</label>
                            <select
                                value={filters.class_id ?? ''}
                                onChange={(e) => applyFilter(String(filters.exam_id ?? ''), e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="">All Classes</option>
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </section>

                <div className="grid gap-6 lg:grid-cols-3">
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <h2 className="text-sm font-bold text-slate-900 uppercase dark:text-slate-100">
                            Add / Update Exam Slot
                        </h2>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Examination</label>
                            <select
                                required
                                value={form.data.exam_id}
                                onChange={(e) => form.setData('exam_id', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                {exams.map((ex) => (
                                    <option key={ex.id} value={ex.id}>
                                        {ex.name_en}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Class / Section</label>
                            <select
                                required
                                value={form.data.class_id}
                                onChange={(e) => {
                                    form.setData('class_id', e.target.value);
                                    form.setData('subject_id', '');
                                }}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                {classes.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Subject</label>
                            <select
                                required
                                value={form.data.subject_id}
                                onChange={(e) => form.setData('subject_id', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="">Select Subject</option>
                                {(filteredSubjects.length > 0 ? filteredSubjects : subjects).map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name_en} {s.code ? `(${s.code})` : ''} — Class {s.class_level}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <div className="sm:col-span-3">
                                <label className="block text-xs font-medium text-slate-500">Exam Date</label>
                                <input
                                    type="date"
                                    required
                                    value={form.data.exam_date}
                                    onChange={(e) => form.setData('exam_date', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Start</label>
                                <input
                                    type="time"
                                    required
                                    value={form.data.start_time}
                                    onChange={(e) => form.setData('start_time', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-slate-500">End Time</label>
                                <input
                                    type="time"
                                    required
                                    value={form.data.end_time}
                                    onChange={(e) => form.setData('end_time', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Room / Hall</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Hall 101"
                                    value={form.data.room_number}
                                    onChange={(e) => form.setData('room_number', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Roll Seat Range</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Roll 01 - 45"
                                    value={form.data.seat_range}
                                    onChange={(e) => form.setData('seat_range', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Invigilator Name</label>
                            <input
                                type="text"
                                placeholder="Room invigilator"
                                value={form.data.invigilator_name}
                                onChange={(e) => form.setData('invigilator_name', e.target.value)}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700 disabled:opacity-50"
                        >
                            {form.processing ? 'Saving…' : 'Save Exam Schedule'}
                        </button>
                    </form>

                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase dark:bg-slate-950/40">
                                    <tr>
                                        <th className="px-4 py-3">Date & Time</th>
                                        <th className="px-4 py-3">Class</th>
                                        <th className="px-4 py-3">Subject</th>
                                        <th className="px-4 py-3">Hall / Seat</th>
                                        <th className="px-4 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {schedules.map((s) => (
                                        <tr key={s.id}>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900 dark:text-slate-100">
                                                    {s.exam_date}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {s.start_time} – {s.end_time}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-xs font-medium">{s.class_label}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-slate-900 dark:text-slate-100">
                                                    {s.subject_name}
                                                </div>
                                                {s.subject_code && (
                                                    <div className="font-mono text-xs text-slate-400">Code: {s.subject_code}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-xs">
                                                <div>{s.room_number || '—'}</div>
                                                {s.seat_range && <div className="text-slate-500">{s.seat_range}</div>}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => router.delete(`/admin/exams/schedules/${s.id}`, { preserveScroll: true })}
                                                    className="text-xs font-medium text-rose-600 hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {schedules.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                                                No exam schedule dates added yet. Add subjects using the form on the left.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>
            {seatPreviewOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Exam Hall Seat Plan Preview
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Template: {effectiveSeatTemplate.name || 'Default'} ({effectiveSeatTemplate.cards_per_row} per row)
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/admin/exams/seat-plan?exam_id=${filters.exam_id || ''}&class_id=${filters.class_id || ''}${seatTplId ? `&template_id=${seatTplId}` : ''}`}
                                    className="rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5"
                                >
                                    Open Printable Seat Plan
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setSeatPreviewOpen(false)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            <SeatPlanSheet
                                school={effectiveSchool}
                                exam={selectedExamObj}
                                template={effectiveSeatTemplate}
                                students={previewSeatRows}
                            />
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={seatStudioOpen}
                documentType="seat_plan"
                editingTemplate={editingSeatTpl}
                onClose={() => setSeatStudioOpen(false)}
                renderPreview={(draft) => (
                    <SeatPlanSheet
                        school={effectiveSchool}
                        exam={selectedExamObj}
                        template={draft}
                        students={previewSeatRows.slice(0, 6)}
                    />
                )}
            />
        </DashboardLayout>
    );
}
