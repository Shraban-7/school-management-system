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
    sessions: { value: string | number; label: string }[];
    classes: { value: string | number; label: string }[];
    genders: string[];
    bloodGroups: string[];
    religions: string[];
}

const STEPS = [
    {
        key: 'student',
        label: 'Student details',
        shortLabel: 'Student',
        icon: 'user',
    },
    {
        key: 'guardian',
        label: 'Guardian & family',
        shortLabel: 'Family',
        icon: 'users',
    },
    {
        key: 'address',
        label: 'Address & background',
        shortLabel: 'Background',
        icon: 'graduation-cap',
    },
] as const;

/** Fields belonging to each step — used to jump to the right step on server errors. */
const STEP_FIELDS: string[][] = [
    [
        'name_en',
        'name_bn',
        'date_of_birth',
        'gender',
        'blood_group',
        'religion',
        'nationality',
        'birth_certificate_number',
        'session_id',
        'class_id',
        'roll_number',
        'academic_year',
        'photo',
    ],
    [
        'guardian_name',
        'guardian_relation',
        'guardian_phone',
        'guardian_address',
        'father_name_en',
        'father_name_bn',
        'father_nid',
        'father_phone',
        'father_occupation',
        'mother_name_en',
        'mother_name_bn',
        'mother_nid',
        'mother_phone',
        'mother_occupation',
    ],
    [
        'present_address',
        'permanent_address',
        'previous_school',
        'previous_class',
        'previous_gpa',
        'is_active',
    ],
];

const REQUIRED_FIELDS = [
    'name_en',
    'name_bn',
    'gender',
    'session_id',
    'class_id',
    'roll_number',
];

function stepForField(field: string): number {
    const index = STEP_FIELDS.findIndex((fields) => fields.includes(field));
    return index === -1 ? 0 : index;
}

export default function StudentsCreate({
    sidebar,
    sessions,
    classes,
    genders,
    bloodGroups,
    religions,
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
        date_of_birth: '',
        gender: '',
        blood_group: '',
        religion: '',
        nationality: '',
        birth_certificate_number: '',
        session_id: '' as string | number,
        class_id: '' as string | number,
        roll_number: '',
        academic_year: '',
        guardian_name: '',
        guardian_relation: '',
        guardian_phone: '',
        guardian_address: '',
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
        present_address: '',
        permanent_address: '',
        previous_school: '',
        previous_class: '',
        previous_gpa: '' as string | number,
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
        if (!String(form.session_id))
            next.session_id = 'Please select a session.';
        if (!String(form.class_id)) next.class_id = 'Please select a class.';
        if (!form.roll_number.trim())
            next.roll_number = 'Roll number is required.';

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
            '/admin/students',
            {
                name_en: form.name_en,
                name_bn: form.name_bn,
                date_of_birth: form.date_of_birth,
                gender: form.gender,
                blood_group: form.blood_group,
                religion: form.religion,
                nationality: form.nationality,
                birth_certificate_number: form.birth_certificate_number,
                session_id: Number(form.session_id),
                class_id: Number(form.class_id),
                roll_number: form.roll_number,
                academic_year: form.academic_year,
                guardian_name: form.guardian_name,
                guardian_relation: form.guardian_relation,
                guardian_phone: form.guardian_phone,
                guardian_address: form.guardian_address,
                father_name_en: form.father_name_en,
                father_name_bn: form.father_name_bn,
                father_nid: form.father_nid,
                father_phone: form.father_phone,
                father_occupation: form.father_occupation,
                mother_name_en: form.mother_name_en,
                mother_name_bn: form.mother_name_bn,
                mother_nid: form.mother_nid,
                mother_phone: form.mother_phone,
                mother_occupation: form.mother_occupation,
                present_address: form.present_address,
                permanent_address: form.permanent_address,
                previous_school: form.previous_school,
                previous_class: form.previous_class,
                previous_gpa: form.previous_gpa
                    ? Number(form.previous_gpa)
                    : null,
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
            <Head title="Add student" />

            <div className="mx-auto max-w-5xl space-y-4">
                <header className="flex items-start gap-3">
                    <Link
                        href="/admin/students"
                        className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                        <AppIcon name="arrow-left" className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            Management
                        </p>
                        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                            Add student
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            Enroll a student in three short steps.{' '}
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
                    {/* STEP 1 — Student details */}
                    {step === 0 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="user"
                                title="Student details"
                                description="Core identity and enrollment information."
                            />

                            {/* Compact photo uploader */}
                            <div className="mt-4 flex flex-col gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950/40">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                    {photoPreview ? (
                                        <img
                                            src={photoPreview}
                                            alt="Student photo preview"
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
                                            id="student_photo"
                                            type="file"
                                            accept="image/*"
                                            onChange={handlePhotoChange}
                                            className="peer sr-only"
                                        />
                                        <label
                                            htmlFor="student_photo"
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
                                        Used on the student list, ID cards and
                                        admit cards.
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
                                        placeholder="e.g. Rahim Uddin"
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
                                        placeholder="যেমন: রহিম উদ্দিন"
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
                                            <option
                                                key={g}
                                                value={g.toLowerCase()}
                                            >
                                                {g}
                                            </option>
                                        ))}
                                    </SelectInput>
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
                                    label="Session"
                                    htmlFor="session_id"
                                    required
                                    error={errors.session_id}
                                >
                                    <SelectInput
                                        id="session_id"
                                        value={form.session_id}
                                        onChange={(e) =>
                                            updateField(
                                                'session_id',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.session_id}
                                    >
                                        <option value="" disabled>
                                            Select session
                                        </option>
                                        {sessions.map((s) => (
                                            <option
                                                key={s.value}
                                                value={s.value}
                                            >
                                                {s.label}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Class"
                                    htmlFor="class_id"
                                    required
                                    error={errors.class_id}
                                >
                                    <SelectInput
                                        id="class_id"
                                        value={form.class_id}
                                        onChange={(e) =>
                                            updateField(
                                                'class_id',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.class_id}
                                    >
                                        <option value="" disabled>
                                            Select class
                                        </option>
                                        {classes.map((c) => (
                                            <option
                                                key={c.value}
                                                value={c.value}
                                            >
                                                {c.label}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Roll number"
                                    htmlFor="roll_number"
                                    required
                                    error={errors.roll_number}
                                >
                                    <TextInput
                                        id="roll_number"
                                        value={form.roll_number}
                                        onChange={(e) =>
                                            updateField(
                                                'roll_number',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        placeholder="e.g. 12"
                                        inputMode="numeric"
                                        invalid={!!errors.roll_number}
                                    />
                                </Field>

                                <Field
                                    label="Academic year"
                                    htmlFor="academic_year"
                                    error={errors.academic_year}
                                >
                                    <TextInput
                                        id="academic_year"
                                        value={form.academic_year}
                                        onChange={(e) =>
                                            updateField(
                                                'academic_year',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        placeholder="e.g. 2026"
                                        invalid={!!errors.academic_year}
                                    />
                                </Field>

                                <Field
                                    label="Blood group"
                                    htmlFor="blood_group"
                                    error={errors.blood_group}
                                >
                                    <SelectInput
                                        id="blood_group"
                                        value={form.blood_group}
                                        onChange={(e) =>
                                            updateField(
                                                'blood_group',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.blood_group}
                                    >
                                        <option value="" disabled>
                                            Select blood group
                                        </option>
                                        {bloodGroups.map((bg) => (
                                            <option key={bg} value={bg}>
                                                {bg}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Religion"
                                    htmlFor="religion"
                                    error={errors.religion}
                                >
                                    <SelectInput
                                        id="religion"
                                        value={form.religion}
                                        onChange={(e) =>
                                            updateField(
                                                'religion',
                                                e.target.value,
                                            )
                                        }
                                        invalid={!!errors.religion}
                                    >
                                        <option value="" disabled>
                                            Select religion
                                        </option>
                                        {religions.map((r) => (
                                            <option key={r} value={r}>
                                                {r}
                                            </option>
                                        ))}
                                    </SelectInput>
                                </Field>

                                <Field
                                    label="Nationality"
                                    htmlFor="nationality"
                                    error={errors.nationality}
                                >
                                    <TextInput
                                        id="nationality"
                                        value={form.nationality}
                                        onChange={(e) =>
                                            updateField(
                                                'nationality',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        placeholder="e.g. Bangladeshi"
                                        invalid={!!errors.nationality}
                                    />
                                </Field>

                                <Field
                                    label="Birth certificate number"
                                    htmlFor="birth_certificate_number"
                                    error={errors.birth_certificate_number}
                                >
                                    <TextInput
                                        id="birth_certificate_number"
                                        value={form.birth_certificate_number}
                                        onChange={(e) =>
                                            updateField(
                                                'birth_certificate_number',
                                                e.target.value,
                                            )
                                        }
                                        type="text"
                                        invalid={
                                            !!errors.birth_certificate_number
                                        }
                                    />
                                </Field>
                            </div>
                        </section>
                    )}

                    {/* STEP 2 — Guardian & family */}
                    {step === 1 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="users"
                                title="Guardian & family"
                                description="Optional — you can add or update these details later."
                            />

                            <div className="mt-4 space-y-4">
                                <div>
                                    <SubHeading
                                        icon="phone"
                                        title="Guardian"
                                        description="Primary contact for the student."
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label="Guardian name"
                                            htmlFor="guardian_name"
                                            error={errors.guardian_name}
                                        >
                                            <TextInput
                                                id="guardian_name"
                                                value={form.guardian_name}
                                                onChange={(e) =>
                                                    updateField(
                                                        'guardian_name',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={!!errors.guardian_name}
                                            />
                                        </Field>

                                        <Field
                                            label="Relationship"
                                            htmlFor="guardian_relation"
                                            error={errors.guardian_relation}
                                        >
                                            <TextInput
                                                id="guardian_relation"
                                                value={form.guardian_relation}
                                                onChange={(e) =>
                                                    updateField(
                                                        'guardian_relation',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                placeholder="e.g. Father, Uncle"
                                                invalid={
                                                    !!errors.guardian_relation
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Guardian phone"
                                            htmlFor="guardian_phone"
                                            error={errors.guardian_phone}
                                        >
                                            <TextInput
                                                id="guardian_phone"
                                                value={form.guardian_phone}
                                                onChange={(e) =>
                                                    updateField(
                                                        'guardian_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                type="tel"
                                                placeholder="017XXXXXXXX"
                                                inputMode="tel"
                                                invalid={
                                                    !!errors.guardian_phone
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Guardian address"
                                            htmlFor="guardian_address"
                                            error={errors.guardian_address}
                                            className="sm:col-span-2 lg:col-span-3"
                                        >
                                            <TextInput
                                                id="guardian_address"
                                                value={form.guardian_address}
                                                onChange={(e) =>
                                                    updateField(
                                                        'guardian_address',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.guardian_address
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading icon="user" title="Father" />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label="Father's name (English)"
                                            htmlFor="father_name_en"
                                            error={errors.father_name_en}
                                        >
                                            <TextInput
                                                id="father_name_en"
                                                value={form.father_name_en}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_name_en',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.father_name_en
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Father's name (Bangla)"
                                            htmlFor="father_name_bn"
                                            error={errors.father_name_bn}
                                        >
                                            <TextInput
                                                id="father_name_bn"
                                                value={form.father_name_bn}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_name_bn',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.father_name_bn
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Father's NID"
                                            htmlFor="father_nid"
                                            error={errors.father_nid}
                                        >
                                            <TextInput
                                                id="father_nid"
                                                value={form.father_nid}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_nid',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={!!errors.father_nid}
                                            />
                                        </Field>

                                        <Field
                                            label="Father's phone"
                                            htmlFor="father_phone"
                                            error={errors.father_phone}
                                        >
                                            <TextInput
                                                id="father_phone"
                                                value={form.father_phone}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                type="tel"
                                                placeholder="017XXXXXXXX"
                                                inputMode="tel"
                                                invalid={!!errors.father_phone}
                                            />
                                        </Field>

                                        <Field
                                            label="Father's occupation"
                                            htmlFor="father_occupation"
                                            error={errors.father_occupation}
                                        >
                                            <TextInput
                                                id="father_occupation"
                                                value={form.father_occupation}
                                                onChange={(e) =>
                                                    updateField(
                                                        'father_occupation',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.father_occupation
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading icon="user" title="Mother" />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label="Mother's name (English)"
                                            htmlFor="mother_name_en"
                                            error={errors.mother_name_en}
                                        >
                                            <TextInput
                                                id="mother_name_en"
                                                value={form.mother_name_en}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_name_en',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.mother_name_en
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Mother's name (Bangla)"
                                            htmlFor="mother_name_bn"
                                            error={errors.mother_name_bn}
                                        >
                                            <TextInput
                                                id="mother_name_bn"
                                                value={form.mother_name_bn}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_name_bn',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.mother_name_bn
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="Mother's NID"
                                            htmlFor="mother_nid"
                                            error={errors.mother_nid}
                                        >
                                            <TextInput
                                                id="mother_nid"
                                                value={form.mother_nid}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_nid',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={!!errors.mother_nid}
                                            />
                                        </Field>

                                        <Field
                                            label="Mother's phone"
                                            htmlFor="mother_phone"
                                            error={errors.mother_phone}
                                        >
                                            <TextInput
                                                id="mother_phone"
                                                value={form.mother_phone}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                type="tel"
                                                placeholder="017XXXXXXXX"
                                                inputMode="tel"
                                                invalid={!!errors.mother_phone}
                                            />
                                        </Field>

                                        <Field
                                            label="Mother's occupation"
                                            htmlFor="mother_occupation"
                                            error={errors.mother_occupation}
                                        >
                                            <TextInput
                                                id="mother_occupation"
                                                value={form.mother_occupation}
                                                onChange={(e) =>
                                                    updateField(
                                                        'mother_occupation',
                                                        e.target.value,
                                                    )
                                                }
                                                type="text"
                                                invalid={
                                                    !!errors.mother_occupation
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* STEP 3 — Address & background */}
                    {step === 2 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="graduation-cap"
                                title="Address & background"
                                description="Optional — address history and previous education."
                            />

                            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Present address"
                                    htmlFor="present_address"
                                    error={errors.present_address}
                                >
                                    <TextArea
                                        id="present_address"
                                        value={form.present_address}
                                        onChange={(e) =>
                                            updateField(
                                                'present_address',
                                                e.target.value,
                                            )
                                        }
                                        rows={3}
                                        placeholder="House, road, area, district"
                                        invalid={!!errors.present_address}
                                    />
                                </Field>

                                <Field
                                    label="Permanent address"
                                    htmlFor="permanent_address"
                                    error={errors.permanent_address}
                                >
                                    <TextArea
                                        id="permanent_address"
                                        value={form.permanent_address}
                                        onChange={(e) =>
                                            updateField(
                                                'permanent_address',
                                                e.target.value,
                                            )
                                        }
                                        rows={3}
                                        placeholder="House, road, area, district"
                                        invalid={!!errors.permanent_address}
                                    />
                                </Field>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <SubHeading
                                    icon="book-open"
                                    title="Previous education"
                                    description="Where the student studied before joining."
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                                    <Field
                                        label="Previous school"
                                        htmlFor="previous_school"
                                        error={errors.previous_school}
                                        className="sm:col-span-2"
                                    >
                                        <TextInput
                                            id="previous_school"
                                            value={form.previous_school}
                                            onChange={(e) =>
                                                updateField(
                                                    'previous_school',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            invalid={!!errors.previous_school}
                                        />
                                    </Field>

                                    <Field
                                        label="Previous class"
                                        htmlFor="previous_class"
                                        error={errors.previous_class}
                                    >
                                        <TextInput
                                            id="previous_class"
                                            value={form.previous_class}
                                            onChange={(e) =>
                                                updateField(
                                                    'previous_class',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            invalid={!!errors.previous_class}
                                        />
                                    </Field>

                                    <Field
                                        label="Previous GPA"
                                        htmlFor="previous_gpa"
                                        error={errors.previous_gpa}
                                    >
                                        <TextInput
                                            id="previous_gpa"
                                            value={form.previous_gpa}
                                            onChange={(e) =>
                                                updateField(
                                                    'previous_gpa',
                                                    e.target.value,
                                                )
                                            }
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            max="5"
                                            placeholder="0.00 – 5.00"
                                            invalid={!!errors.previous_gpa}
                                        />
                                    </Field>
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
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
                                            Active student
                                        </span>
                                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                            Inactive students are hidden from
                                            attendance and results.
                                        </span>
                                    </span>
                                </label>
                            </div>
                        </section>
                    )}

                    {/* Sticky action bar */}
                    <div className="sticky bottom-4 z-20 mt-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                        <div className="flex items-center justify-between gap-3">
                            {step === 0 ? (
                                <Link
                                    href="/admin/students"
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
                                            : 'Create student'}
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
