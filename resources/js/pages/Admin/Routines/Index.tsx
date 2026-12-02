import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { ClassRoutineSheet, type RoutineSlotItem } from '@/components/ClassRoutineSheet';
import type { SchoolInfo } from '@/components/DocumentBranding';
import { DocumentTemplateStudioModal } from '@/components/DocumentTemplateStudioModal';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface RoutineSlot {
    id: number;
    day_of_week: string;
    period_number: number;
    start_time: string;
    end_time: string;
    subject_name: string | null;
    subject_name_bn?: string | null;
    teacher_name: string | null;
    room_number: string | null;
    shift: string;
    is_break: boolean;
    break_label: string | null;
}

interface Props {
    school?: SchoolInfo;
    template?: DocumentTemplateConfig;
    routineTemplates?: DocumentTemplate[];
    classes: Array<{ id: number; label: string; class_level: string; shift: string; room_number?: string | null }>;
    selectedClassId: number | null;
    routines: RoutineSlotItem[];
    subjects: Array<{ id: number; name_en: string; code?: string | null; class_level: string }>;
    teachers: Array<{ id: number; name_en: string; designation?: string | null; shift?: string }>;
    weekDays: string[];
    sidebar: SidebarConfig;
}

export default function AdminRoutinesIndex({
    school,
    template,
    routineTemplates = [],
    classes,
    selectedClassId,
    routines,
    subjects,
    teachers,
    weekDays,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage<{ flash?: { message?: string }; errors?: Record<string, string>; school?: SchoolInfo }>().props;
    const { flash, errors } = pageProps;
    const effectiveSchool: SchoolInfo = school ?? pageProps.school ?? { name_en: 'Institution Name' };

    const [tplId, setTplId] = useState(
        template?.id ? String(template.id) : routineTemplates[0]?.id ? String(routineTemplates[0].id) : '',
    );
    const activeTpl = routineTemplates.find((tpl) => String(tpl.id) === String(tplId)) ?? routineTemplates[0];
    const effectiveTpl: DocumentTemplateConfig = activeTpl ?? template ?? FALLBACK_DOCUMENT_TEMPLATES.class_routine;

    const [previewOpen, setPreviewOpen] = useState(false);
    const [studioOpen, setStudioOpen] = useState(false);
    const [editingTpl, setEditingTpl] = useState<DocumentTemplate | null>(null);

    useEffect(() => {
        if (routineTemplates.length > 0 && !routineTemplates.some((tpl) => String(tpl.id) === String(tplId))) {
            setTplId(String(routineTemplates[0].id));
        }
    }, [routineTemplates, tplId]);

    const activeClass = classes.find((c) => c.id === selectedClassId);

    const form = useForm({
        class_id: selectedClassId ? String(selectedClassId) : classes[0]?.id ? String(classes[0].id) : '',
        day_of_week: 'sunday',
        period_number: 1,
        start_time: '09:00',
        end_time: '09:45',
        subject_id: '',
        teacher_id: '',
        room_number: activeClass?.room_number ?? '',
        shift: activeClass?.shift ?? 'morning',
        is_break: false,
        break_label: 'Tiffin Break',
    });

    const filteredSubjects = activeClass
        ? subjects.filter((s) => s.class_level === activeClass.class_level)
        : subjects;

    const periods = Array.from(new Set([1, 2, 3, 4, 5, 6, ...routines.map((r) => r.period_number)])).sort((a, b) => a - b);

    function submit(e: React.FormEvent) {
        e.preventDefault();
        form.post('/admin/routines', { preserveScroll: true });
    }

    return (
        <DashboardLayout>
            <Head title="Class Routine Builder" />

            <div className="space-y-6">
                <header className="no-print flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
                            Academic Timetable (Bangladesh Week: Sun – Thu)
                        </p>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            Class Routine Builder (ক্লাস রুটিন)
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Assign periods with automatic teacher and classroom clash prevention. Friday &amp; Saturday remain off by default.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {routineTemplates.length > 0 && (
                            <select
                                aria-label="Class Routine Template"
                                value={tplId}
                                onChange={(e) => setTplId(e.target.value)}
                                className="h-9 max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                {routineTemplates.map((tpl) => (
                                    <option key={tpl.id} value={tpl.id}>
                                        {tpl.name}{tpl.is_default ? ' ★' : ''}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                setEditingTpl(activeTpl ?? null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="settings" className="h-3.5 w-3.5" />
                            Customize Template
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setEditingTpl(null);
                                setStudioOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="plus" className="h-3.5 w-3.5" />
                            New Template
                        </button>
                        <button
                            type="button"
                            onClick={() => setPreviewOpen(true)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                            <AppIcon name="eye" className="h-3.5 w-3.5" />
                            Preview Routine
                        </button>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Print Class Routine
                        </button>
                    </div>
                </header>

                {flash?.message && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.message}
                    </div>
                )}

                {errors && Object.keys(errors).length > 0 && (
                    <div className="rounded-md border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        {Object.values(errors).map((err, i) => (
                            <div key={i}>{err}</div>
                        ))}
                    </div>
                )}

                <div className="no-print grid gap-6 lg:grid-cols-4">
                    <form
                        onSubmit={submit}
                        className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900"
                    >
                        <h2 className="text-sm font-bold text-slate-900 uppercase dark:text-slate-100">Assign Period Slot</h2>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Class / Section</label>
                            <select
                                value={selectedClassId ?? ''}
                                onChange={(e) => {
                                    form.setData('class_id', e.target.value);
                                    router.get('/admin/routines', { class_id: e.target.value }, { preserveState: false });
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

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Day</label>
                                <select
                                    value={form.data.day_of_week}
                                    onChange={(e) => form.setData('day_of_week', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm capitalize dark:border-slate-700 dark:bg-slate-950"
                                >
                                    {weekDays.map((d) => (
                                        <option key={d} value={d}>
                                            {d}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Period #</label>
                                <input
                                    type="number"
                                    min={1}
                                    max={12}
                                    value={form.data.period_number}
                                    onChange={(e) => form.setData('period_number', Number(e.target.value))}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Start</label>
                                <input
                                    type="time"
                                    value={form.data.start_time}
                                    onChange={(e) => form.setData('start_time', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">End</label>
                                <input
                                    type="time"
                                    value={form.data.end_time}
                                    onChange={(e) => form.setData('end_time', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                            <input
                                type="checkbox"
                                checked={form.data.is_break}
                                onChange={(e) => form.setData('is_break', e.target.checked)}
                            />
                            Mark as Tiffin / Prayer Break
                        </label>

                        {!form.data.is_break ? (
                            <>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Subject</label>
                                    <select
                                        value={form.data.subject_id}
                                        onChange={(e) => form.setData('subject_id', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        <option value="">Select Subject</option>
                                        {(filteredSubjects.length > 0 ? filteredSubjects : subjects).map((s) => (
                                            <option key={s.id} value={s.id}>
                                                {s.name_en} (Class {s.class_level})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Assigned Teacher</label>
                                    <select
                                        value={form.data.teacher_id}
                                        onChange={(e) => form.setData('teacher_id', e.target.value)}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        <option value="">Optional Teacher</option>
                                        {teachers.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name_en}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Room</label>
                                        <input
                                            type="text"
                                            value={form.data.room_number}
                                            onChange={(e) => form.setData('room_number', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-slate-500">Shift</label>
                                        <select
                                            value={form.data.shift}
                                            onChange={(e) => form.setData('shift', e.target.value)}
                                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                        >
                                            <option value="morning">Morning</option>
                                            <option value="day">Day</option>
                                            <option value="general">General</option>
                                        </select>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Break Label</label>
                                <input
                                    type="text"
                                    value={form.data.break_label}
                                    onChange={(e) => form.setData('break_label', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="w-full rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                        >
                            Save Routine Period
                        </button>
                    </form>

                    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                            Weekly Timetable — {activeClass?.label ?? 'Select Class'}
                        </h2>
                        <table className="min-w-full border-collapse border border-slate-200 text-xs dark:border-slate-800">
                            <thead className="bg-slate-50 text-left font-bold uppercase dark:bg-slate-950/40">
                                <tr>
                                    <th className="border border-slate-200 px-3 py-2 dark:border-slate-800">Day</th>
                                    {periods.map((p) => (
                                        <th key={p} className="border border-slate-200 px-3 py-2 dark:border-slate-800">
                                            Period {p}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {weekDays.map((day) => (
                                    <tr key={day}>
                                        <td className="border border-slate-200 bg-slate-50/50 px-3 py-2 font-bold capitalize dark:border-slate-800 dark:bg-slate-950/20">
                                            {day}
                                        </td>
                                        {periods.map((p) => {
                                            const slot = routines.find((r) => r.day_of_week === day && r.period_number === p);
                                            return (
                                                <td key={p} className="border border-slate-200 px-2.5 py-2 align-top dark:border-slate-800">
                                                    {slot ? (
                                                        <div>
                                                            {slot.is_break ? (
                                                                <span className="font-semibold text-amber-700">{slot.break_label}</span>
                                                            ) : (
                                                                <>
                                                                    <div className="font-bold text-slate-900 dark:text-slate-100">
                                                                        {slot.subject_name}
                                                                    </div>
                                                                    {slot.teacher_name && (
                                                                        <div className="text-[11px] text-slate-500">{slot.teacher_name}</div>
                                                                    )}
                                                                </>
                                                            )}
                                                            <div className="mt-0.5 text-[10px] text-slate-400">
                                                                {slot.start_time}–{slot.end_time}
                                                                {slot.room_number ? ` • Rm ${slot.room_number}` : ''}
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={() => router.delete(`/admin/routines/${slot.id}`, { preserveScroll: true })}
                                                                className="no-print mt-1 text-[10px] font-medium text-rose-600 hover:underline"
                                                            >
                                                                Remove
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-300">—</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </div>

                {/* Printable Formatted Sheet */}
                <div className="hidden print:block">
                    <ClassRoutineSheet
                        school={effectiveSchool}
                        template={effectiveTpl}
                        titleLabel={`Weekly Routine — ${activeClass?.label ?? 'Class'}`}
                        subtitleLabel={activeClass?.room_number ? `Room: ${activeClass.room_number}` : null}
                        routines={routines}
                        weekDays={weekDays}
                    />
                </div>
            </div>

            {previewOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Class Routine Print Preview — {activeClass?.label ?? 'Selected Class'}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Template: {effectiveTpl.name || 'Default'}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5"
                                >
                                    Print Routine
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewOpen(false)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-5 dark:bg-slate-950">
                            <ClassRoutineSheet
                                school={effectiveSchool}
                                template={effectiveTpl}
                                titleLabel={`Weekly Routine — ${activeClass?.label ?? 'Class'}`}
                                subtitleLabel={activeClass?.room_number ? `Room: ${activeClass.room_number}` : null}
                                routines={routines}
                                weekDays={weekDays}
                            />
                        </div>
                    </div>
                </div>
            )}

            <DocumentTemplateStudioModal
                open={studioOpen}
                documentType="class_routine"
                editingTemplate={editingTpl}
                onClose={() => setStudioOpen(false)}
                renderPreview={(draft) => (
                    <ClassRoutineSheet
                        school={effectiveSchool}
                        template={draft}
                        titleLabel={`Weekly Routine — ${activeClass?.label ?? 'Class 9 - A'}`}
                        subtitleLabel={activeClass?.room_number ? `Room: ${activeClass.room_number}` : null}
                        routines={routines}
                        weekDays={weekDays}
                    />
                )}
            />
        </DashboardLayout>
    );
}
