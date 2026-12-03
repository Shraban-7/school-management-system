import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import {
    Field,
    SectionHeader,
    SelectInput,
    TextInput,
} from '@/components/FormFields';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    sidebar: SidebarConfig;
    versions: string[];
    groupStreams: string[];
    teachers?: { value: number; label: string }[];
}

const SECTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const SECTION_PRESETS: { label: string; sections: string[] }[] = [
    { label: 'A · B', sections: ['A', 'B'] },
    { label: 'A · B · C', sections: ['A', 'B', 'C'] },
    { label: 'A · B · C · D', sections: ['A', 'B', 'C', 'D'] },
    { label: 'A – E', sections: ['A', 'B', 'C', 'D', 'E'] },
];

const CLASS_LEVEL_SUGGESTIONS = [
    'Play',
    'Nursery',
    'KG',
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'Class 6',
    'Class 7',
    'Class 8',
    'Class 9',
    'Class 10',
    'Class 11 (XI)',
    'Class 12 (XII)',
];

const SHIFTS = [
    { value: 'general', label: 'General / Day' },
    { value: 'morning', label: 'Morning shift (প্রভাতী)' },
    { value: 'day', label: 'Day shift (দিবা)' },
];

const GUIDE_STEPS = [
    {
        icon: 'book-open',
        title: '1. Class details',
        text: 'Pick the version, class level and group.',
    },
    {
        icon: 'layers',
        title: '2. Pick sections',
        text: 'Tap a preset like A · B · C, or add your own.',
    },
    {
        icon: 'check-circle',
        title: '3. Create all',
        text: 'One click creates every selected section.',
    },
];

function sameSections(a: string[], b: string[]): boolean {
    return (
        a.length === b.length && a.every((value, index) => value === b[index])
    );
}

export default function ClassesAndSectionsCreate({
    sidebar,
    versions,
    groupStreams,
    teachers = [],
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const [form, setForm] = useState({
        version: versions[0] ?? '',
        class_level: '',
        group_stream: '',
        shift: 'general',
        room_number: '',
        class_teacher_id: '',
        capacity: '',
    });
    const [sections, setSections] = useState<string[]>(['A', 'B', 'C']);
    const [customSection, setCustomSection] = useState('');
    const [showOptional, setShowOptional] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const sectionError =
        errors.sections ||
        Object.entries(errors).find(([key]) =>
            key.startsWith('sections.'),
        )?.[1];

    const sectionCount = sections.length;

    const summary = useMemo(
        () => [
            { label: 'Version', value: form.version || '—' },
            { label: 'Class', value: form.class_level || '—' },
            { label: 'Group', value: form.group_stream || 'General' },
            {
                label: 'Shift',
                value:
                    SHIFTS.find((shift) => shift.value === form.shift)?.label ??
                    'General / Day',
            },
        ],
        [form.version, form.class_level, form.group_stream, form.shift],
    );

    function setField(key: keyof typeof form, value: string) {
        setForm((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    }

    function toggleSection(section: string) {
        setSections((prev) =>
            prev.includes(section)
                ? prev.filter((value) => value !== section)
                : [...prev, section],
        );
        setErrors((prev) => ({ ...prev, sections: '' }));
    }

    function applyPreset(preset: string[]) {
        setSections([...preset]);
        setErrors((prev) => ({ ...prev, sections: '' }));
    }

    function removeSection(section: string) {
        setSections((prev) => prev.filter((value) => value !== section));
    }

    function addCustomSection() {
        const value = customSection.trim();

        if (!value) return;

        if (value.length > 30) {
            setErrors((prev) => ({
                ...prev,
                sections: 'Section name must be 30 characters or less.',
            }));
            return;
        }

        if (
            sections.some(
                (section) => section.toLowerCase() === value.toLowerCase(),
            )
        ) {
            setCustomSection('');
            return;
        }

        setSections((prev) => [...prev, value]);
        setCustomSection('');
        setErrors((prev) => ({ ...prev, sections: '' }));
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();

        const nextErrors: Record<string, string> = {};

        if (!form.version) nextErrors.version = 'Choose a version.';
        if (!form.class_level.trim())
            nextErrors.class_level = 'Enter a class level.';
        if (sections.length === 0)
            nextErrors.sections = 'Pick at least one section.';

        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) return;

        setProcessing(true);

        router.post(
            '/admin/classes-and-sections',
            {
                ...form,
                group_stream: form.group_stream || null,
                room_number: form.room_number || null,
                class_teacher_id: form.class_teacher_id
                    ? Number(form.class_teacher_id)
                    : null,
                capacity: form.capacity ? Number(form.capacity) : null,
                sections,
            },
            {
                onError: (err) => setErrors(err),
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <DashboardLayout>
            <Head title="Add class & sections" />

            <div className="mx-auto max-w-5xl space-y-5">
                <header className="flex items-center gap-3">
                    <Link
                        href="/admin/classes-and-sections"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        aria-label="Back to classes & sections"
                    >
                        <AppIcon name="arrow-left" className="h-5 w-5" />
                    </Link>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            Management
                        </p>
                        <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            Add class &amp; sections
                        </h1>
                        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                            Set up a class once and create all of its sections
                            in a single click.
                        </p>
                    </div>
                </header>

                <ol className="grid gap-3 sm:grid-cols-3">
                    {GUIDE_STEPS.map((step) => (
                        <li
                            key={step.title}
                            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-950/50 dark:text-accent-300">
                                <AppIcon name={step.icon} className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                    {step.title}
                                </p>
                                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                    {step.text}
                                </p>
                            </div>
                        </li>
                    ))}
                </ol>

                <form
                    onSubmit={submit}
                    className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
                >
                    <div className="space-y-5">
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="book-open"
                                title="Class details"
                                description="The level and group shared by every section."
                            />

                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Version"
                                    htmlFor="version"
                                    required
                                    error={errors.version}
                                >
                                    <SelectInput
                                        id="version"
                                        value={form.version}
                                        onChange={(e) =>
                                            setField('version', e.target.value)
                                        }
                                        invalid={!!errors.version}
                                    >
                                        <option value="" disabled>
                                            Select version
                                        </option>
                                        {versions.map((version) => (
                                            <option
                                                key={version}
                                                value={version}
                                            >
                                                {version}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Class level"
                                    htmlFor="class_level"
                                    required
                                    error={errors.class_level}
                                >
                                    <TextInput
                                        id="class_level"
                                        list="class-level-suggestions"
                                        value={form.class_level}
                                        onChange={(e) =>
                                            setField(
                                                'class_level',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="e.g. Class 9"
                                        invalid={!!errors.class_level}
                                    />
                                    <datalist id="class-level-suggestions">
                                        {CLASS_LEVEL_SUGGESTIONS.map(
                                            (level) => (
                                                <option
                                                    key={level}
                                                    value={level}
                                                />
                                            ),
                                        )}
                                    </datalist>
                                </Field>

                                <Field
                                    label="Group / stream"
                                    htmlFor="group_stream"
                                    error={errors.group_stream}
                                >
                                    <SelectInput
                                        id="group_stream"
                                        value={form.group_stream}
                                        onChange={(e) =>
                                            setField(
                                                'group_stream',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.group_stream}
                                    >
                                        <option value="">
                                            None (primary / general)
                                        </option>
                                        {groupStreams.map((group) => (
                                            <option key={group} value={group}>
                                                {group}
                                            </option>
                                        ))}
                                    </SelectInput>
                                    <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                                        Usually needed for classes 9–12.
                                    </p>
                                </Field>

                                <Field
                                    label="Shift"
                                    htmlFor="shift"
                                    error={errors.shift}
                                >
                                    <SelectInput
                                        id="shift"
                                        value={form.shift}
                                        onChange={(e) =>
                                            setField('shift', e.target.value)
                                        }
                                        invalid={!!errors.shift}
                                    >
                                        {SHIFTS.map((shift) => (
                                            <option
                                                key={shift.value}
                                                value={shift.value}
                                            >
                                                {shift.label}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="layers"
                                title="Sections"
                                description="Select one or many. Each becomes its own class section."
                            />

                            <div className="mt-4">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Quick presets
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-2">
                                    {SECTION_PRESETS.map((preset) => {
                                        const active = sameSections(
                                            sections,
                                            preset.sections,
                                        );
                                        return (
                                            <button
                                                key={preset.label}
                                                type="button"
                                                onClick={() =>
                                                    applyPreset(preset.sections)
                                                }
                                                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
                                                    active
                                                        ? 'border-accent-500 bg-accent-50 text-accent-700 dark:border-accent-700 dark:bg-accent-950/50 dark:text-accent-300'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:border-accent-400 hover:text-accent-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-accent-600 dark:hover:text-accent-300'
                                                }`}
                                            >
                                                <AppIcon
                                                    name="sparkles"
                                                    className="h-3.5 w-3.5"
                                                />
                                                {preset.label}
                                            </button>
                                        );
                                    })}
                                    {sections.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSections([])}
                                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Common sections
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-2">
                                    {SECTION_LETTERS.map((letter) => {
                                        const active =
                                            sections.includes(letter);
                                        return (
                                            <button
                                                key={letter}
                                                type="button"
                                                onClick={() =>
                                                    toggleSection(letter)
                                                }
                                                aria-pressed={active}
                                                className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm font-semibold transition ${
                                                    active
                                                        ? 'border-accent-500 bg-accent-600 text-white shadow-sm'
                                                        : 'border-slate-200 bg-white text-slate-700 hover:border-accent-400 hover:text-accent-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-accent-600 dark:hover:text-accent-300'
                                                }`}
                                            >
                                                {letter}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="mt-4">
                                <label
                                    htmlFor="custom-section"
                                    className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                                >
                                    Add a custom section
                                </label>
                                <div className="mt-1 flex items-start gap-2">
                                    <TextInput
                                        id="custom-section"
                                        value={customSection}
                                        onChange={(e) =>
                                            setCustomSection(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addCustomSection();
                                            }
                                        }}
                                        placeholder="e.g. Rose, Blue, Morning"
                                        maxLength={30}
                                    />
                                    <button
                                        type="button"
                                        onClick={addCustomSection}
                                        className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                    >
                                        <AppIcon
                                            name="plus"
                                            className="h-4 w-4"
                                        />
                                        Add
                                    </button>
                                </div>
                            </div>

                            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/40">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        Selected sections
                                    </p>
                                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                        {sectionCount} selected
                                    </span>
                                </div>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {sections.length > 0 ? (
                                        sections.map((section) => (
                                            <span
                                                key={section}
                                                className="inline-flex items-center gap-1 rounded-full border border-accent-200 bg-white py-1 pr-1 pl-2.5 text-xs font-semibold text-accent-700 dark:border-accent-800 dark:bg-slate-900 dark:text-accent-300"
                                            >
                                                {section}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeSection(section)
                                                    }
                                                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-accent-500 transition hover:bg-accent-100 hover:text-accent-700 dark:hover:bg-accent-950"
                                                    aria-label={`Remove section ${section}`}
                                                >
                                                    <AppIcon
                                                        name="close"
                                                        className="h-3 w-3"
                                                    />
                                                </button>
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                            No sections selected yet.
                                        </span>
                                    )}
                                </div>
                            </div>

                            {sectionError && (
                                <p className="mt-2 text-xs text-rose-500">
                                    {sectionError}
                                </p>
                            )}
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-start justify-between gap-3">
                                <SectionHeader
                                    icon="sparkles"
                                    title="Optional details"
                                    description="Room, class teacher and capacity for every section."
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowOptional((value) => !value)
                                    }
                                    aria-expanded={showOptional}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                >
                                    {showOptional ? 'Hide' : 'Show'}
                                    <AppIcon
                                        name={
                                            showOptional
                                                ? 'chevron-up'
                                                : 'chevron-down'
                                        }
                                        className="h-4 w-4"
                                    />
                                </button>
                            </div>

                            {showOptional && (
                                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                                    <Field
                                        label="Room number"
                                        htmlFor="room_number"
                                        error={errors.room_number}
                                    >
                                        <TextInput
                                            id="room_number"
                                            value={form.room_number}
                                            onChange={(e) =>
                                                setField(
                                                    'room_number',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. 201"
                                            invalid={!!errors.room_number}
                                        />
                                    </Field>

                                    <Field
                                        label="Class teacher"
                                        htmlFor="class_teacher_id"
                                        error={errors.class_teacher_id}
                                    >
                                        <SelectInput
                                            id="class_teacher_id"
                                            value={form.class_teacher_id}
                                            onChange={(e) =>
                                                setField(
                                                    'class_teacher_id',
                                                    e.target.value,
                                                )
                                            }
                                            invalid={!!errors.class_teacher_id}
                                        >
                                            <option value="">Unassigned</option>
                                            {teachers.map((teacher) => (
                                                <option
                                                    key={teacher.value}
                                                    value={teacher.value}
                                                >
                                                    {teacher.label}
                                                </option>
                                            ))}
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label="Capacity"
                                        htmlFor="capacity"
                                        error={errors.capacity}
                                    >
                                        <TextInput
                                            id="capacity"
                                            type="number"
                                            min={1}
                                            max={300}
                                            value={form.capacity}
                                            onChange={(e) =>
                                                setField(
                                                    'capacity',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="e.g. 40"
                                            invalid={!!errors.capacity}
                                        />
                                    </Field>
                                </div>
                            )}
                        </section>
                    </div>

                    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                You&apos;re creating
                            </h2>

                            <dl className="mt-3 space-y-2 text-sm">
                                {summary.map((row) => (
                                    <div
                                        key={row.label}
                                        className="flex items-start justify-between gap-3"
                                    >
                                        <dt className="text-slate-500 dark:text-slate-400">
                                            {row.label}
                                        </dt>
                                        <dd className="text-right font-medium text-slate-800 dark:text-slate-200">
                                            {row.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>

                            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                    Sections
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {sections.length > 0 ? (
                                        sections.map((section) => (
                                            <span
                                                key={section}
                                                className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                            >
                                                {section}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-xs text-slate-400 dark:text-slate-500">
                                            None selected
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 rounded-lg bg-accent-50 px-3 py-2 text-center text-sm font-semibold text-accent-700 dark:bg-accent-950/50 dark:text-accent-300">
                                {sectionCount} section
                                {sectionCount === 1 ? '' : 's'} will be created
                            </div>

                            <button
                                type="submit"
                                disabled={processing || sectionCount === 0}
                                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <AppIcon
                                    name={processing ? 'refresh' : 'check'}
                                    className={`h-4 w-4 ${
                                        processing ? 'animate-spin' : ''
                                    }`}
                                />
                                {processing
                                    ? 'Creating…'
                                    : sectionCount > 0
                                      ? `Create ${sectionCount} section${
                                            sectionCount === 1 ? '' : 's'
                                        }`
                                      : 'Select a section'}
                            </button>

                            <Link
                                href="/admin/classes-and-sections"
                                className="mt-2 inline-flex w-full items-center justify-center rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </Link>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
                            <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                                <AppIcon
                                    name="sparkles"
                                    className="h-3.5 w-3.5 text-accent-500"
                                />
                                Quick tip
                            </p>
                            <p className="mt-1.5 leading-relaxed text-slate-500 dark:text-slate-400">
                                Use a preset like{' '}
                                <strong className="text-slate-700 dark:text-slate-300">
                                    A · B · C
                                </strong>{' '}
                                to create three sections in one click. Any
                                optional room, teacher or capacity is applied to
                                every selected section.
                            </p>
                        </div>
                    </aside>
                </form>
            </div>
        </DashboardLayout>
    );
}
