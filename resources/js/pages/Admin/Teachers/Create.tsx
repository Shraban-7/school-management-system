import React, { useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import {
    Field,
    SectionHeader,
    SelectInput,
    SubHeading,
    TextArea,
    TextInput,
} from '@/components/FormFields';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    sidebar: SidebarConfig;
    genders: string[];
    designations: string[];
}

const STEPS = [
    {
        key: 'details',
        label: 'Teacher details',
        shortLabel: 'Details',
        icon: 'user',
    },
    {
        key: 'family',
        label: 'Family & address',
        shortLabel: 'Family',
        icon: 'users',
    },
    {
        key: 'employment',
        label: 'Employment & background',
        shortLabel: 'Employment',
        icon: 'briefcase',
    },
] as const;

/** Fields belonging to each step — used to jump to the right step on server errors. */
const STEP_FIELDS: string[][] = [
    [
        'name_en',
        'name_bn',
        'gender',
        'designation',
        'mobile',
        'email',
        'date_of_birth',
        'religion',
        'nid_number',
        'photo',
    ],
    ['father_name', 'mother_name', 'address_present', 'address_permanent'],
    ['qualification', 'subject_specialization', 'joining_date', 'is_active'],
];

const REQUIRED_FIELDS = ['name_en', 'name_bn', 'gender', 'designation'];

function stepForField(field: string): number {
    const index = STEP_FIELDS.findIndex((fields) => fields.includes(field));
    return index === -1 ? 0 : index;
}

export default function TeachersCreate({
    sidebar,
    genders,
    designations,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const page = usePage<any>();
    const flash = page.props.flash?.message ?? null;

    const [form, setForm] = useState({
        name_en: '',
        name_bn: '',
        gender: '',
        designation: '',
        date_of_birth: '',
        religion: '',
        mobile: '',
        email: '',
        qualification: '',
        subject_specialization: '',
        father_name: '',
        mother_name: '',
        nid_number: '',
        address_present: '',
        address_permanent: '',
        joining_date: '',
        is_active: true,
    });

    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [step, setStep] = useState(0);
    const [processing, setProcessing] = useState(false);

    // Revoke the previous preview URL whenever it changes or the page unmounts.
    useEffect(() => {
        return () => {
            if (photoPreview) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    function goToStep(next: number) {
        setStep(next);
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function updateField(key: string, value: any) {
        setForm((prev) => ({ ...prev, [key]: value }));

        // Clear the error for this field as soon as the user fixes it.
        setErrors((prev) => {
            if (!prev[key]) {
                return prev;
            }
            const next = { ...prev };
            delete next[key];
            return next;
        });
    }

    function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] ?? null;
        setPhotoFile(file);
        setPhotoPreview(file ? URL.createObjectURL(file) : null);
        setErrors((prev) => {
            if (!prev.photo) {
                return prev;
            }
            const next = { ...prev };
            delete next.photo;
            return next;
        });
    }

    function clearPhoto() {
        setPhotoFile(null);
        setPhotoPreview(null);
    }

    function validateRequired(): boolean {
        const next: Record<string, string> = {};

        if (!form.name_en.trim()) next.name_en = 'Name (English) is required.';
        if (!form.name_bn.trim()) next.name_bn = 'Name (Bangla) is required.';
        if (!form.gender) next.gender = 'Please select a gender.';
        if (!form.designation)
            next.designation = 'Please select a designation.';

        setErrors((prev) => {
            const cleaned = { ...prev };
            for (const key of REQUIRED_FIELDS) {
                delete cleaned[key];
            }
            return { ...cleaned, ...next };
        });

        return Object.keys(next).length === 0;
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();

        // "Next" is a submit button too, so Enter advances the wizard.
        if (step < STEPS.length - 1) {
            if (step === 0 && !validateRequired()) {
                return;
            }
            goToStep(step + 1);
            return;
        }

        if (!validateRequired()) {
            goToStep(0);
            return;
        }

        router.post(
            '/admin/teachers',
            {
                ...form,
                photo: photoFile,
                is_active: form.is_active ? 1 : 0,
            },
            {
                forceFormData: true,
                preserveState: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: (err) => {
                    setErrors(err);
                    const keys = Object.keys(err);
                    if (keys.length > 0) {
                        goToStep(Math.min(...keys.map(stepForField)));
                    }
                },
            },
        );
    }

    const hasErrors = Object.keys(errors).length > 0;
    const progress = ((step + 1) / STEPS.length) * 100;

    return (
        <DashboardLayout>
            <Head title="Add teacher" />

            <div className="mx-auto max-w-5xl space-y-4">
                <header className="flex items-start gap-3">
                    <Link
                        href="/admin/teachers"
                        className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                        <AppIcon name="arrow-left" className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            Management
                        </p>
                        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                            Add teacher
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            Enroll a teacher in three short steps.{' '}
                            <span className="text-rose-500">*</span> marks
                            required fields.
                        </p>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash}
                    </div>
                )}

                {/* Step indicator */}
                <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <ol className="flex items-center gap-1.5">
                        {STEPS.map((s, index) => {
                            const isActive = index === step;
                            const isDone = index < step;

                            return (
                                <li key={s.key} className="min-w-0 flex-1">
                                    <button
                                        type="button"
                                        onClick={() => goToStep(index)}
                                        aria-current={
                                            isActive ? 'step' : undefined
                                        }
                                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition ${
                                            isActive
                                                ? 'bg-accent-50 dark:bg-accent-950/40'
                                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                        }`}
                                    >
                                        <span
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                                isActive
                                                    ? 'bg-accent-600 text-white'
                                                    : isDone
                                                      ? 'bg-emerald-500 text-white'
                                                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                            }`}
                                        >
                                            {isDone ? (
                                                <AppIcon
                                                    name="check"
                                                    className="h-3.5 w-3.5"
                                                />
                                            ) : (
                                                index + 1
                                            )}
                                        </span>
                                        <span
                                            className={`min-w-0 truncate text-xs font-semibold sm:text-sm ${
                                                isActive
                                                    ? 'text-accent-700 dark:text-accent-300'
                                                    : 'text-slate-600 dark:text-slate-300'
                                            }`}
                                        >
                                            <span className="hidden sm:inline">
                                                {s.label}
                                            </span>
                                            <span className="sm:hidden">
                                                {s.shortLabel}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ol>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                            className="h-full rounded-full bg-accent-600 transition-all duration-300"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>

                {hasErrors && (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                        <AppIcon
                            name="alert-circle"
                            className="mt-0.5 h-4 w-4 shrink-0"
                        />
                        <span>
                            Please fix the highlighted fields before continuing.
                        </span>
                    </div>
                )}

                <form onSubmit={submit} noValidate>
                    {/* STEP 1 — Teacher details */}
                    {step === 0 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="user"
                                title="Teacher details"
                                description="Identity, role and contact information."
                            />

                            {/* Compact photo uploader */}
                            <div className="mt-4 flex flex-col gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950/40">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                    {photoPreview ? (
                                        <img
                                            src={photoPreview}
                                            alt="Teacher photo preview"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <AppIcon
                                            name="user"
                                            className="h-6 w-6 text-slate-300 dark:text-slate-600"
                                        />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <input
                                            id="teacher_photo"
                                            type="file"
                                            accept="image/*"
                                            onChange={handlePhotoChange}
                                            className="peer sr-only"
                                        />
                                        <label
                                            htmlFor="teacher_photo"
                                            className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        >
                                            {photoPreview
                                                ? 'Change photo'
                                                : 'Choose photo'}
                                        </label>
                                        {photoPreview && (
                                            <button
                                                type="button"
                                                onClick={clearPhoto}
                                                className="rounded-md px-2 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                            >
                                                Remove
                                            </button>
                                        )}
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            Optional · JPG, PNG or WebP · max
                                            2MB
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                        Used on the teacher list and profile.
                                    </p>
                                    {errors.photo && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.photo}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <Field
                                    label="Name (English)"
                                    htmlFor="name_en"
                                    required
                                    error={errors.name_en}
                                >
                                    <TextInput
                                        id="name_en"
                                        value={form.name_en}
                                        onChange={(e) =>
                                            updateField(
                                                'name_en',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        placeholder="e.g. Farhana Yasmin"
                                        autoComplete="off"
                                        invalid={!!errors.name_en}
                                    />
                                </Field>

                                <Field
                                    label="Name (Bangla)"
                                    htmlFor="name_bn"
                                    required
                                    error={errors.name_bn}
                                >
                                    <TextInput
                                        id="name_bn"
                                        value={form.name_bn}
                                        onChange={(e) =>
                                            updateField(
                                                'name_bn',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        placeholder="যেমন: ফারহানা ইয়াসমিন"
                                        invalid={!!errors.name_bn}
                                    />
                                </Field>

                                <Field
                                    label="Gender"
                                    htmlFor="gender"
                                    required
                                    error={errors.gender}
                                >
                                    <SelectInput
                                        id="gender"
                                        value={form.gender}
                                        onChange={(e) =>
                                            updateField(
                                                'gender',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.gender}
                                    >
                                        <option value="" disabled>
                                            Select gender
                                        </option>
                                        {genders.map((g) => (
                                            <option key={g} value={g}>
                                                {g}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Designation"
                                    htmlFor="designation"
                                    required
                                    error={errors.designation}
                                >
                                    <SelectInput
                                        id="designation"
                                        value={form.designation}
                                        onChange={(e) =>
                                            updateField(
                                                'designation',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.designation}
                                    >
                                        <option value="" disabled>
                                            Select designation
                                        </option>
                                        {designations.map((d) => (
                                            <option key={d} value={d}>
                                                {d}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Mobile"
                                    htmlFor="mobile"
                                    error={errors.mobile}
                                >
                                    <TextInput
                                        id="mobile"
                                        value={form.mobile}
                                        onChange={(e) =>
                                            updateField(
                                                'mobile',
                                                e.target.value,
                                            )
                                        }
                                        type="tel"
                                        placeholder="017XXXXXXXX"
                                        inputMode="tel"
                                        invalid={!!errors.mobile}
                                    />
                                </Field>

                                <Field
                                    label="Email"
                                    htmlFor="email"
                                    error={errors.email}
                                >
                                    <TextInput
                                        id="email"
                                        value={form.email}
                                        onChange={(e) =>
                                            updateField('email', e.target.value)
                                        }
                                        type="email"
                                        placeholder="name@school.edu"
                                        invalid={!!errors.email}
                                    />
                                </Field>

                                <Field
                                    label="Date of birth"
                                    htmlFor="date_of_birth"
                                    error={errors.date_of_birth}
                                >
                                    <TextInput
                                        id="date_of_birth"
                                        value={form.date_of_birth}
                                        onChange={(e) =>
                                            updateField(
                                                'date_of_birth',
                                                e.target.value,
                                            )
                                        }
                                        type="date"
                                        invalid={!!errors.date_of_birth}
                                    />
                                </Field>

                                <Field
                                    label="Religion"
                                    htmlFor="religion"
                                    error={errors.religion}
                                >
                                    <TextInput
                                        id="religion"
                                        value={form.religion}
                                        onChange={(e) =>
                                            updateField(
                                                'religion',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        invalid={!!errors.religion}
                                    />
                                </Field>

                                <Field
                                    label="NID number"
                                    htmlFor="nid_number"
                                    error={errors.nid_number}
                                >
                                    <TextInput
                                        id="nid_number"
                                        value={form.nid_number}
                                        onChange={(e) =>
                                            updateField(
                                                'nid_number',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        invalid={!!errors.nid_number}
                                    />
                                </Field>
                            </div>
                        </section>
                    )}

                    {/* STEP 2 — Family & address */}
                    {step === 1 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="users"
                                title="Family & address"
                                description="Optional — you can add or update these details later."
                            />

                            <div className="mt-4 space-y-4">
                                <div>
                                    <SubHeading
                                        icon="user"
                                        title="Family"
                                        description="Parents or next of kin."
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label="Father's name"
                                            htmlFor="father_name"
                                            error={errors.father_name}
                                        >
                                            <TextInput
                                                id="father_name"
                                                value={form.father_name}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_name',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={!!errors.father_name}
                                            />
                                        </Field>

                                        <Field
                                            label="Mother's name"
                                            htmlFor="mother_name"
                                            error={errors.mother_name}
                                        >
                                            <TextInput
                                                id="mother_name"
                                                value={form.mother_name}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_name',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={!!errors.mother_name}
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading
                                        icon="home"
                                        title="Address"
                                        description="Present and permanent contact addresses."
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label="Present address"
                                            htmlFor="address_present"
                                            error={errors.address_present}
                                        >
                                            <TextArea
                                                id="address_present"
                                                value={form.address_present}
                                                onChange={(e) =>
                                                    updateField(
                                                        'address_present',
                                                        e.target.value,
                                                    )
                                                }
                                                rows={3}
                                                placeholder="House, road, area, district"
                                                invalid={
                                                    !!errors.address_present
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Permanent address"
                                            htmlFor="address_permanent"
                                            error={errors.address_permanent}
                                        >
                                            <TextArea
                                                id="address_permanent"
                                                value={form.address_permanent}
                                                onChange={(e) =>
                                                    updateField(
                                                        'address_permanent',
                                                        e.target.value,
                                                    )
                                                }
                                                rows={3}
                                                placeholder="House, road, area, district"
                                                invalid={
                                                    !!errors.address_permanent
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* STEP 3 — Employment & background */}
                    {step === 2 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="briefcase"
                                title="Employment & background"
                                description="Optional — qualifications, specialization and joining details."
                            />

                            <div className="mt-4 space-y-4">
                                <div>
                                    <SubHeading
                                        icon="graduation-cap"
                                        title="Academic"
                                        description="Highest qualification and teaching subject."
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label="Qualification"
                                            htmlFor="qualification"
                                            error={errors.qualification}
                                        >
                                            <TextInput
                                                id="qualification"
                                                value={form.qualification}
                                                onChange={(e) =>
                                                    updateField(
                                                        'qualification',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                placeholder="e.g. M.Sc in Mathematics"
                                                invalid={!!errors.qualification}
                                            />
                                        </Field>

                                        <Field
                                            label="Subject specialization"
                                            htmlFor="subject_specialization"
                                            error={
                                                errors.subject_specialization
                                            }
                                        >
                                            <TextInput
                                                id="subject_specialization"
                                                value={
                                                    form.subject_specialization
                                                }
                                                onChange={(e) =>
                                                    updateField(
                                                        'subject_specialization',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                placeholder="e.g. Mathematics, Physics"
                                                invalid={
                                                    !!errors.subject_specialization
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading
                                        icon="calendar"
                                        title="Employment"
                                        description="Joining date and account status."
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label="Joining date"
                                            htmlFor="joining_date"
                                            error={errors.joining_date}
                                        >
                                            <TextInput
                                                id="joining_date"
                                                value={form.joining_date}
                                                onChange={(e) =>
                                                    updateField(
                                                        'joining_date',
                                                        e.target.value,
                                                    )
                                                }
                                                type="date"
                                                invalid={!!errors.joining_date}
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <label
                                        htmlFor="is_active"
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-950/70"
                                    >
                                        <input
                                            id="is_active"
                                            checked={form.is_active}
                                            onChange={(e) =>
                                                updateField(
                                                    'is_active',
                                                    e.target.checked,
                                                )
                                            }
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 dark:border-slate-600"
                                        />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                                Active teacher
                                            </span>
                                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                                Inactive teachers are hidden
                                                from routine and attendance
                                                duties.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Sticky action bar */}
                    <div className="sticky bottom-4 z-20 mt-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                        <div className="flex items-center justify-between gap-3">
                            {step === 0 ? (
                                <Link
                                    href="/admin/teachers"
                                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                >
                                    Cancel
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => goToStep(step - 1)}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                >
                                    <AppIcon
                                        name="chevron-left"
                                        className="h-4 w-4"
                                    />
                                    Back
                                </button>
                            )}

                            <div className="flex items-center gap-2">
                                <span className="hidden text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
                                    Step {step + 1} of {STEPS.length}
                                </span>

                                {step < STEPS.length - 1 ? (
                                    <button
                                        type="submit"
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                                    >
                                        Next
                                        <AppIcon
                                            name="chevron-right"
                                            className="h-4 w-4"
                                        />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <AppIcon
                                            name={
                                                processing ? 'refresh' : 'check'
                                            }
                                            className={`h-4 w-4 ${
                                                processing ? 'animate-spin' : ''
                                            }`}
                                        />
                                        {processing
                                            ? 'Saving…'
                                            : 'Create teacher'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
