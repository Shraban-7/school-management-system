import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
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
import type { AdmissionApplicationData } from '@/components/AdmissionFormSheet';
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

interface Props {
    application: AdmissionApplicationData | null;
    sessions: SessionOption[];
    classes: ClassOption[];
    documentChecklist: Record<string, string>;
    sidebar: SidebarConfig;
}

const STEPS = [
    {
        key: 'student',
        label: 'Student & class',
        shortLabel: 'Student',
        icon: 'user',
    },
    {
        key: 'family',
        label: 'Family & guardian',
        shortLabel: 'Family',
        icon: 'users',
    },
    {
        key: 'review',
        label: 'Documents & review',
        shortLabel: 'Review',
        icon: 'file-text',
    },
] as const;

/** Fields belonging to each step — used to jump to the right step on server errors. */
const STEP_FIELDS: string[][] = [
    [
        'session_id',
        'class_id',
        'applicant_name_en',
        'applicant_name_bn',
        'date_of_birth',
        'gender',
        'blood_group',
        'birth_certificate_number',
        'applying_for_class',
        'version',
        'shift',
        'group',
        'photo',
        'remove_photo',
    ],
    [
        'father_name_en',
        'father_phone',
        'father_nid',
        'mother_name_en',
        'mother_phone',
        'guardian_name',
        'guardian_phone',
        'present_address',
    ],
    [
        'previous_school',
        'previous_gpa',
        'tc_number',
        'submitted_documents',
        'admission_fee_amount',
        'fee_paid',
        'payment_reference',
        'admission_test_date',
        'admission_test_score',
        'status',
        'remarks',
    ],
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function stepForField(field: string): number {
    const base = field.split('.')[0];
    const index = STEP_FIELDS.findIndex((fields) => fields.includes(base));
    return index === -1 ? 0 : index;
}

export default function AdmissionFormPage({
    application,
    sessions,
    classes,
    documentChecklist,
    sidebar,
}: Props) {
    const { isBangla } = useI18n();
    const sidebarStack = useSidebarStack();

    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const copy = (en: string, bn: string) => (isBangla ? bn : en);

    const isEditing = !!application;
    const activeSessionId =
        sessions.find((s) => s.is_active)?.id ?? sessions[0]?.id ?? null;
    const initialClassLevel = application?.class_id
        ? classes.find((c) => String(c.id) === String(application.class_id))
              ?.class_level
        : undefined;

    const [form, setForm] = useState(() => ({
        session_id: application?.session_id
            ? String(application.session_id)
            : activeSessionId
              ? String(activeSessionId)
              : '',
        class_id: application?.class_id ? String(application.class_id) : '',
        applicant_name_en: application?.applicant_name_en ?? '',
        applicant_name_bn: application?.applicant_name_bn ?? '',
        date_of_birth: application?.date_of_birth ?? '',
        gender: application?.gender || 'Male',
        blood_group: application?.blood_group ?? '',
        religion: application?.religion ?? 'Islam',
        nationality: application?.nationality ?? 'Bangladeshi',
        birth_certificate_number: application?.birth_certificate_number ?? '',
        applying_for_class:
            initialClassLevel || application?.applying_for_class || '',
        version: application?.version ?? 'Bangla',
        shift: application?.shift ?? 'Morning',
        group: application?.group ?? '',
        father_name_en: application?.father_name_en ?? '',
        father_name_bn: application?.father_name_bn ?? '',
        father_nid: application?.father_nid ?? '',
        father_phone: application?.father_phone ?? '',
        father_occupation: application?.father_occupation ?? '',
        mother_name_en: application?.mother_name_en ?? '',
        mother_name_bn: application?.mother_name_bn ?? '',
        mother_nid: application?.mother_nid ?? '',
        mother_phone: application?.mother_phone ?? '',
        mother_occupation: application?.mother_occupation ?? '',
        guardian_name: application?.guardian_name ?? '',
        guardian_relation: application?.guardian_relation ?? 'Father',
        guardian_phone: application?.guardian_phone ?? '',
        guardian_address: application?.guardian_address ?? '',
        present_address: application?.present_address ?? '',
        permanent_address: application?.permanent_address ?? '',
        previous_school: application?.previous_school ?? '',
        previous_class: application?.previous_class ?? '',
        previous_gpa:
            application?.previous_gpa !== null &&
            application?.previous_gpa !== undefined
                ? String(application.previous_gpa)
                : '',
        tc_number: application?.tc_number ?? '',
        submitted_documents:
            application?.submitted_documents ?? ([] as string[]),
        admission_fee_amount: String(application?.admission_fee_amount ?? 500),
        fee_paid: !!application?.fee_paid,
        payment_reference: application?.payment_reference ?? '',
        admission_test_date: application?.admission_test_date ?? '',
        admission_test_score:
            application?.admission_test_score !== null &&
            application?.admission_test_score !== undefined
                ? String(application.admission_test_score)
                : '',
        status: application?.status || 'pending',
        remarks: application?.remarks ?? '',
    }));

    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [step, setStep] = useState(0);
    const [saving, setSaving] = useState(false);

    // Revoke the previous preview URL whenever it changes or the page unmounts.
    useEffect(() => {
        return () => {
            if (photoPreview) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    const classLevelOptions = useMemo(() => {
        const levels = Array.from(
            new Set(classes.map((c) => c.class_level).filter(Boolean)),
        );

        if (levels.length === 0) {
            levels.push(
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
                'Class 11',
                'Class 12',
            );
        }

        // Keep a legacy value visible even if no matching class row exists.
        if (
            form.applying_for_class &&
            !levels.includes(form.applying_for_class)
        ) {
            levels.push(form.applying_for_class);
        }

        return levels;
    }, [classes, form.applying_for_class]);

    const sectionOptions = useMemo(
        () => classes.filter((c) => c.class_level === form.applying_for_class),
        [classes, form.applying_for_class],
    );

    const photoSrc =
        photoPreview ??
        (application?.photo_url && !removePhoto ? application.photo_url : null);

    function goToStep(next: number) {
        setStep(next);
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function updateField(key: string, value: any) {
        setForm((prev) => ({ ...prev, [key]: value }));

        setErrors((prev) => {
            if (!prev[key]) {
                return prev;
            }
            const next = { ...prev };
            delete next[key];
            return next;
        });
    }

    function handleClassChange(level: string) {
        setForm((prev) => {
            const currentStillMatches = classes.some(
                (c) =>
                    String(c.id) === prev.class_id && c.class_level === level,
            );

            return {
                ...prev,
                applying_for_class: level,
                class_id: currentStillMatches ? prev.class_id : '',
            };
        });

        setErrors((prev) => {
            if (!prev.applying_for_class && !prev.class_id) {
                return prev;
            }
            const next = { ...prev };
            delete next.applying_for_class;
            delete next.class_id;
            return next;
        });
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

    function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] ?? null;
        setPhotoFile(file);
        setPhotoPreview(file ? URL.createObjectURL(file) : null);
        if (file) {
            setRemovePhoto(false);
        }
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
        setRemovePhoto(!!application?.photo_url);
    }

    function validateRequired(): boolean {
        const next: Record<string, string> = {};

        if (!form.applicant_name_en.trim()) {
            next.applicant_name_en = copy(
                'Applicant name (English) is required.',
                'আবেদনকারীর নাম (ইংরেজি) আবশ্যক।',
            );
        }
        if (!form.applying_for_class.trim()) {
            next.applying_for_class = copy(
                'Please choose the class being applied for.',
                'আবেদনকৃত শ্রেণি নির্বাচন করুন।',
            );
        }
        if (!form.gender) {
            next.gender = copy(
                'Please select a gender.',
                'লিঙ্গ নির্বাচন করুন।',
            );
        }

        setErrors((prev) => {
            const cleaned = { ...prev };
            for (const key of Object.keys(next)) {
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

        const payload: Record<string, any> = {
            ...form,
            session_id: form.session_id ? Number(form.session_id) : null,
            class_id: form.class_id ? Number(form.class_id) : null,
            previous_gpa: form.previous_gpa ? Number(form.previous_gpa) : null,
            admission_fee_amount: form.admission_fee_amount
                ? Number(form.admission_fee_amount)
                : 0,
            admission_test_score: form.admission_test_score
                ? Number(form.admission_test_score)
                : null,
            fee_paid: form.fee_paid ? 1 : 0,
            photo: photoFile,
            remove_photo: removePhoto ? 1 : 0,
        };

        if (isEditing && application) {
            payload._method = 'put';
        }

        const url =
            isEditing && application
                ? `/admin/admissions/${application.id}`
                : '/admin/admissions';

        router.post(url, payload, {
            forceFormData: true,
            preserveState: true,
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
            onError: (err) => {
                setErrors(err);
                const keys = Object.keys(err);
                if (keys.length > 0) {
                    goToStep(Math.min(...keys.map(stepForField)));
                }
            },
        });
    }

    const pageTitle = isEditing
        ? isBangla
            ? `আবেদন সম্পাদনা (${application?.application_no})`
            : `Edit Application (${application?.application_no})`
        : isBangla
          ? 'নতুন ভর্তির আবেদন'
          : 'New Admission Application';

    const hasErrors = Object.keys(errors).length > 0;
    const progress = ((step + 1) / STEPS.length) * 100;

    return (
        <DashboardLayout>
            <Head title={pageTitle} />

            <div className="mx-auto max-w-5xl space-y-4">
                <header className="flex items-start gap-3">
                    <Link
                        href="/admin/admissions"
                        className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                        <AppIcon name="arrow-left" className="h-4 w-4" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            {copy('Enrollment & Intake', 'ভর্তি ও নিবন্ধন')}
                        </p>
                        <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                            {pageTitle}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                            {isEditing
                                ? copy(
                                      'Update the application in three short steps.',
                                      'তিনটি সংক্ষিপ্ত ধাপে আবেদনটি হালনাগাদ করুন।',
                                  )
                                : copy(
                                      'Capture a new applicant in three short steps — optional details can be added later.',
                                      'তিনটি সংক্ষিপ্ত ধাপে নতুন আবেদনকারীর তথ্য দিন — ঐচ্ছিক তথ্য পরে যোগ করা যাবে।',
                                  )}{' '}
                            <span className="text-rose-500">*</span>{' '}
                            {copy(
                                'marks required fields.',
                                'আবশ্যক ঘর নির্দেশ করে।',
                            )}
                        </p>
                    </div>
                </header>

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
                            {copy(
                                'Please fix the highlighted fields before saving.',
                                'সংরক্ষণের আগে চিহ্নিত ঘরগুলো ঠিক করুন।',
                            )}
                        </span>
                    </div>
                )}

                <form onSubmit={submit} noValidate>
                    {/* STEP 1 — Student & class */}
                    {step === 0 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="user"
                                title={copy(
                                    'Student & class',
                                    'শিক্ষার্থী ও শ্রেণি',
                                )}
                                description={copy(
                                    'Core identity, photo and class placement.',
                                    'মূল পরিচয়, ছবি ও শ্রেণি নির্ধারণ।',
                                )}
                            />

                            {/* Compact photo uploader */}
                            <div className="mt-4 flex flex-col gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950/40">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                                    {photoSrc ? (
                                        <img
                                            src={photoSrc}
                                            alt={copy(
                                                'Applicant photo preview',
                                                'আবেদনকারীর ছবির প্রিভিউ',
                                            )}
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
                                            id="applicant_photo"
                                            type="file"
                                            accept="image/*"
                                            onChange={handlePhotoChange}
                                            className="peer sr-only"
                                        />
                                        <label
                                            htmlFor="applicant_photo"
                                            className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition peer-focus-visible:ring-2 peer-focus-visible:ring-accent-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                        >
                                            {photoSrc
                                                ? copy(
                                                      'Change photo',
                                                      'ছবি বদলান',
                                                  )
                                                : copy(
                                                      'Choose photo',
                                                      'ছবি নির্বাচন করুন',
                                                  )}
                                        </label>
                                        {photoSrc && (
                                            <button
                                                type="button"
                                                onClick={clearPhoto}
                                                className="rounded-md px-2 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                                            >
                                                {copy('Remove', 'মুছুন')}
                                            </button>
                                        )}
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {copy(
                                                'Optional · JPG, PNG or WebP · max 2MB',
                                                'ঐচ্ছিক · JPG, PNG বা WebP · সর্বোচ্চ ২ মেগাবাইট',
                                            )}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                        {copy(
                                            'Appears on the admission form, PDF and student profile.',
                                            'ভর্তি ফর্ম, পিডিএফ ও শিক্ষার্থী প্রোফাইলে প্রদর্শিত হবে।',
                                        )}
                                    </p>
                                    {errors.photo && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.photo}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-5">
                                <SubHeading
                                    icon="user"
                                    title={copy(
                                        'Applicant identity',
                                        'আবেদনকারীর পরিচয়',
                                    )}
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <Field
                                        label={copy(
                                            'Name (English)',
                                            'নাম (ইংরেজি)',
                                        )}
                                        htmlFor="applicant_name_en"
                                        required
                                        error={errors.applicant_name_en}
                                    >
                                        <TextInput
                                            id="applicant_name_en"
                                            value={form.applicant_name_en}
                                            onChange={(e) =>
                                                updateField(
                                                    'applicant_name_en',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            placeholder="e.g. Rahim Uddin"
                                            autoComplete="off"
                                            invalid={!!errors.applicant_name_en}
                                        />
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Name (Bangla)',
                                            'নাম (বাংলা)',
                                        )}
                                        htmlFor="applicant_name_bn"
                                        error={errors.applicant_name_bn}
                                    >
                                        <TextInput
                                            id="applicant_name_bn"
                                            value={form.applicant_name_bn}
                                            onChange={(e) =>
                                                updateField(
                                                    'applicant_name_bn',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            placeholder="যেমন: রহিম উদ্দিন"
                                            invalid={!!errors.applicant_name_bn}
                                        />
                                    </Field>

                                    <Field
                                        label={copy('Gender', 'লিঙ্গ')}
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
                                            <option value="Male">
                                                {copy('Male', 'ছাত্র')}
                                            </option>
                                            <option value="Female">
                                                {copy('Female', 'ছাত্রী')}
                                            </option>
                                            <option value="Other">
                                                {copy('Other', 'অন্যান্য')}
                                            </option>
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Date of birth',
                                            'জন্ম তারিখ',
                                        )}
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
                                        label={copy(
                                            'Blood group',
                                            'রক্তের গ্রুপ',
                                        )}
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
                                            <option value="">
                                                {copy(
                                                    'Select',
                                                    'নির্বাচন করুন',
                                                )}
                                            </option>
                                            {bloodGroups.map((bg) => (
                                                <option key={bg} value={bg}>
                                                    {bg}
                                                </option>
                                            ))}
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Birth registration no.',
                                            'জন্ম নিবন্ধন নম্বর',
                                        )}
                                        htmlFor="birth_certificate_number"
                                        error={errors.birth_certificate_number}
                                    >
                                        <TextInput
                                            id="birth_certificate_number"
                                            value={
                                                form.birth_certificate_number
                                            }
                                            onChange={(e) =>
                                                updateField(
                                                    'birth_certificate_number',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            placeholder={copy(
                                                '17-digit number',
                                                '১৭ ডিজিটের নম্বর',
                                            )}
                                            invalid={
                                                !!errors.birth_certificate_number
                                            }
                                        />
                                    </Field>
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <SubHeading
                                    icon="graduation-cap"
                                    title={copy(
                                        'Class placement',
                                        'শ্রেণি নির্ধারণ',
                                    )}
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <Field
                                        label={copy('Class', 'শ্রেণি')}
                                        htmlFor="applying_for_class"
                                        required
                                        error={errors.applying_for_class}
                                    >
                                        <SelectInput
                                            id="applying_for_class"
                                            value={form.applying_for_class}
                                            onChange={(e) =>
                                                handleClassChange(
                                                    e.target.value,
                                                )
                                            }
                                            invalid={
                                                !!errors.applying_for_class
                                            }
                                        >
                                            <option value="">
                                                {copy(
                                                    'Select class',
                                                    'শ্রেণি নির্বাচন করুন',
                                                )}
                                            </option>
                                            {classLevelOptions.map((level) => (
                                                <option
                                                    key={level}
                                                    value={level}
                                                >
                                                    {level}
                                                </option>
                                            ))}
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy('Section', 'শাখা')}
                                        htmlFor="class_id"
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
                                            disabled={
                                                !form.applying_for_class ||
                                                sectionOptions.length === 0
                                            }
                                            className="disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-900"
                                            invalid={!!errors.class_id}
                                        >
                                            <option value="">
                                                {!form.applying_for_class
                                                    ? copy(
                                                          'Select class first',
                                                          'প্রথমে শ্রেণি নির্বাচন করুন',
                                                      )
                                                    : sectionOptions.length ===
                                                        0
                                                      ? copy(
                                                            'No sections for this class',
                                                            'এই শ্রেণিতে কোনো শাখা নেই',
                                                        )
                                                      : copy(
                                                            'Unassigned',
                                                            'অনির্ধারিত',
                                                        )}
                                            </option>
                                            {sectionOptions.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {copy(
                                                        `Section ${c.section_name}`,
                                                        `শাখা ${c.section_name}`,
                                                    )}
                                                </option>
                                            ))}
                                        </SelectInput>
                                        {form.applying_for_class &&
                                            sectionOptions.length > 0 && (
                                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                                    {copy(
                                                        `${sectionOptions.length} section${
                                                            sectionOptions.length ===
                                                            1
                                                                ? ''
                                                                : 's'
                                                        } available for ${
                                                            form.applying_for_class
                                                        }.`,
                                                        `${form.applying_for_class} শ্রেণির জন্য ${sectionOptions.length}টি শাখা পাওয়া গেছে।`,
                                                    )}
                                                </p>
                                            )}
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Academic session',
                                            'শিক্ষাবর্ষ',
                                        )}
                                        htmlFor="session_id"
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
                                            <option value="">
                                                {copy(
                                                    'Select session',
                                                    'শিক্ষাবর্ষ নির্বাচন করুন',
                                                )}
                                            </option>
                                            {sessions.map((s) => (
                                                <option key={s.id} value={s.id}>
                                                    {s.name}
                                                </option>
                                            ))}
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy('Version', 'মাধ্যম')}
                                        htmlFor="version"
                                        error={errors.version}
                                    >
                                        <SelectInput
                                            id="version"
                                            value={form.version}
                                            onChange={(e) =>
                                                updateField(
                                                    'version',
                                                    e.target.value,
                                                )
                                            }
                                            invalid={!!errors.version}
                                        >
                                            <option value="Bangla">
                                                Bangla
                                            </option>
                                            <option value="English">
                                                English
                                            </option>
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy('Shift', 'শিফট')}
                                        htmlFor="shift"
                                        error={errors.shift}
                                    >
                                        <SelectInput
                                            id="shift"
                                            value={form.shift}
                                            onChange={(e) =>
                                                updateField(
                                                    'shift',
                                                    e.target.value,
                                                )
                                            }
                                            invalid={!!errors.shift}
                                        >
                                            <option value="Morning">
                                                {copy('Morning', 'সকাল')}
                                            </option>
                                            <option value="Day">
                                                {copy('Day', 'দিন')}
                                            </option>
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Group (Class 9–12)',
                                            'বিভাগ (নবম–দ্বাদশ)',
                                        )}
                                        htmlFor="group"
                                        error={errors.group}
                                    >
                                        <SelectInput
                                            id="group"
                                            value={form.group}
                                            onChange={(e) =>
                                                updateField(
                                                    'group',
                                                    e.target.value,
                                                )
                                            }
                                            invalid={!!errors.group}
                                        >
                                            <option value="">
                                                {copy('General', 'সাধারণ')}
                                            </option>
                                            <option value="Science">
                                                {copy('Science', 'বিজ্ঞান')}
                                            </option>
                                            <option value="Humanities">
                                                {copy('Humanities', 'মানবিক')}
                                            </option>
                                            <option value="Business Studies">
                                                {copy(
                                                    'Business Studies',
                                                    'ব্যবসায় শিক্ষা',
                                                )}
                                            </option>
                                        </SelectInput>
                                    </Field>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* STEP 2 — Family & guardian */}
                    {step === 1 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="users"
                                title={copy(
                                    'Family & guardian',
                                    'পরিবার ও অভিভাবক',
                                )}
                                description={copy(
                                    'Optional contacts — you can update these later.',
                                    'ঐচ্ছিক যোগাযোগ — পরে হালনাগাদ করা যাবে।',
                                )}
                            />

                            <div className="mt-4 space-y-4">
                                <div>
                                    <SubHeading
                                        icon="user"
                                        title={copy('Father', 'পিতা')}
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        <Field
                                            label={copy(
                                                "Father's name",
                                                'পিতার নাম',
                                            )}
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
                                            label={copy(
                                                "Father's phone",
                                                'পিতার মোবাইল',
                                            )}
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
                                                inputMode="tel"
                                                placeholder="017XXXXXXXX"
                                                invalid={!!errors.father_phone}
                                            />
                                        </Field>

                                        <Field
                                            label={copy(
                                                "Father's NID",
                                                'পিতার এনআইডি',
                                            )}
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
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading
                                        icon="user"
                                        title={copy('Mother', 'মাতা')}
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label={copy(
                                                "Mother's name",
                                                'মাতার নাম',
                                            )}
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
                                            label={copy(
                                                "Mother's phone",
                                                'মাতার মোবাইল',
                                            )}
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
                                                inputMode="tel"
                                                placeholder="017XXXXXXXX"
                                                invalid={!!errors.mother_phone}
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading
                                        icon="phone"
                                        title={copy(
                                            'Guardian contact',
                                            'অভিভাবকের যোগাযোগ',
                                        )}
                                        description={copy(
                                            'Primary person to call about this applicant.',
                                            'আবেদনকারী সম্পর্কে যোগাযোগের প্রধান ব্যক্তি।',
                                        )}
                                    />
                                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                                        <Field
                                            label={copy(
                                                'Guardian name',
                                                'অভিভাবকের নাম',
                                            )}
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
                                            label={copy(
                                                'Guardian phone',
                                                'অভিভাবকের মোবাইল',
                                            )}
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
                                                inputMode="tel"
                                                placeholder="017XXXXXXXX"
                                                invalid={
                                                    !!errors.guardian_phone
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>

                                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                                    <SubHeading
                                        icon="home"
                                        title={copy(
                                            'Present address',
                                            'বর্তমান ঠিকানা',
                                        )}
                                    />
                                    <div className="mt-3">
                                        <Field
                                            label={copy(
                                                'Full address',
                                                'সম্পূর্ণ ঠিকানা',
                                            )}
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
                                                rows={2}
                                                placeholder={copy(
                                                    'House, road, area, district',
                                                    'বাড়ি, রাস্তা, এলাকা, জেলা',
                                                )}
                                                invalid={
                                                    !!errors.present_address
                                                }
                                            />
                                        </Field>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* STEP 3 — Documents & review */}
                    {step === 2 && (
                        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
                            <SectionHeader
                                icon="file-text"
                                title={copy(
                                    'Documents & review',
                                    'কাগজপত্র ও পর্যালোচনা',
                                )}
                                description={copy(
                                    'Previous school, received documents and office review.',
                                    'পূর্ববর্তী বিদ্যালয়, গৃহীত কাগজপত্র ও অফিস পর্যালোচনা।',
                                )}
                            />

                            <div className="mt-4">
                                <SubHeading
                                    icon="book-open"
                                    title={copy(
                                        'Previous school',
                                        'পূর্ববর্তী বিদ্যালয়',
                                    )}
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                                    <Field
                                        label={copy(
                                            'Previous school',
                                            'পূর্ববর্তী বিদ্যালয়ের নাম',
                                        )}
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
                                        label={copy(
                                            'Previous GPA',
                                            'পূর্ববর্তী জিপিএ',
                                        )}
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

                                    <Field
                                        label={copy(
                                            'Transfer certificate (TC) no.',
                                            'ছাড়পত্র (টিসি) নম্বর',
                                        )}
                                        htmlFor="tc_number"
                                        error={errors.tc_number}
                                        className="sm:col-span-3"
                                    >
                                        <TextInput
                                            id="tc_number"
                                            value={form.tc_number}
                                            onChange={(e) =>
                                                updateField(
                                                    'tc_number',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            invalid={!!errors.tc_number}
                                        />
                                    </Field>
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <SubHeading
                                    icon="check-circle"
                                    title={copy(
                                        'Documents received',
                                        'গৃহীত কাগজপত্র',
                                    )}
                                    description={copy(
                                        'Tick the documents submitted with this application.',
                                        'এই আবেদনের সাথে জমা দেওয়া কাগজপত্রে টিক দিন।',
                                    )}
                                />
                                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {Object.entries(documentChecklist).map(
                                        ([key, label]) => {
                                            const checked =
                                                form.submitted_documents.includes(
                                                    key,
                                                );

                                            return (
                                                <label
                                                    key={key}
                                                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition ${
                                                        checked
                                                            ? 'border-accent-300 bg-accent-50/70 text-accent-800 dark:border-accent-700 dark:bg-accent-950/30 dark:text-accent-200'
                                                            : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:bg-slate-950/70'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleDocument(key)
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 dark:border-slate-600"
                                                    />
                                                    <span>{label}</span>
                                                </label>
                                            );
                                        },
                                    )}
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <SubHeading
                                    icon="wallet"
                                    title={copy('Admission fee', 'ভর্তি ফি')}
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <Field
                                        label={copy(
                                            'Admission fee (BDT)',
                                            'ভর্তি ফি (টাকা)',
                                        )}
                                        htmlFor="admission_fee_amount"
                                        error={errors.admission_fee_amount}
                                    >
                                        <TextInput
                                            id="admission_fee_amount"
                                            value={form.admission_fee_amount}
                                            onChange={(e) =>
                                                updateField(
                                                    'admission_fee_amount',
                                                    e.target.value,
                                                )
                                            }
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            invalid={
                                                !!errors.admission_fee_amount
                                            }
                                        />
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Payment reference',
                                            'পেমেন্ট রেফারেন্স',
                                        )}
                                        htmlFor="payment_reference"
                                        error={errors.payment_reference}
                                    >
                                        <TextInput
                                            id="payment_reference"
                                            value={form.payment_reference}
                                            onChange={(e) =>
                                                updateField(
                                                    'payment_reference',
                                                    e.target.value,
                                                )
                                            }
                                            type="text"
                                            placeholder={copy(
                                                'Receipt / bKash TrxID',
                                                'রসিদ / বিকাশ ট্রানজেকশন আইডি',
                                            )}
                                            invalid={!!errors.payment_reference}
                                        />
                                    </Field>

                                    <label
                                        htmlFor="fee_paid"
                                        className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-3 transition hover:bg-slate-50 sm:col-span-2 lg:col-span-1 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-950/70"
                                    >
                                        <input
                                            id="fee_paid"
                                            checked={form.fee_paid}
                                            onChange={(e) =>
                                                updateField(
                                                    'fee_paid',
                                                    e.target.checked,
                                                )
                                            }
                                            type="checkbox"
                                            className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 dark:border-slate-600"
                                        />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                                {copy(
                                                    'Admission fee paid',
                                                    'ভর্তি ফি পরিশোধিত',
                                                )}
                                            </span>
                                            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                                                {copy(
                                                    'Mark once the payment is confirmed.',
                                                    'পেমেন্ট নিশ্চিত হলে চিহ্ন দিন।',
                                                )}
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                                <SubHeading
                                    icon="sparkles"
                                    title={copy(
                                        'Admission test & review',
                                        'ভর্তি পরীক্ষা ও পর্যালোচনা',
                                    )}
                                />
                                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <Field
                                        label={copy(
                                            'Admission test date',
                                            'ভর্তি পরীক্ষার তারিখ',
                                        )}
                                        htmlFor="admission_test_date"
                                        error={errors.admission_test_date}
                                    >
                                        <TextInput
                                            id="admission_test_date"
                                            value={form.admission_test_date}
                                            onChange={(e) =>
                                                updateField(
                                                    'admission_test_date',
                                                    e.target.value,
                                                )
                                            }
                                            type="date"
                                            invalid={
                                                !!errors.admission_test_date
                                            }
                                        />
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Admission test score',
                                            'ভর্তি পরীক্ষার নম্বর',
                                        )}
                                        htmlFor="admission_test_score"
                                        error={errors.admission_test_score}
                                    >
                                        <TextInput
                                            id="admission_test_score"
                                            value={form.admission_test_score}
                                            onChange={(e) =>
                                                updateField(
                                                    'admission_test_score',
                                                    e.target.value,
                                                )
                                            }
                                            type="number"
                                            step="0.5"
                                            invalid={
                                                !!errors.admission_test_score
                                            }
                                        />
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Application status',
                                            'আবেদনের অবস্থা',
                                        )}
                                        htmlFor="status"
                                        error={errors.status}
                                    >
                                        <SelectInput
                                            id="status"
                                            value={form.status}
                                            onChange={(e) =>
                                                updateField(
                                                    'status',
                                                    e.target.value,
                                                )
                                            }
                                            invalid={!!errors.status}
                                        >
                                            <option value="pending">
                                                {copy('Pending', 'অপেক্ষমাণ')}
                                            </option>
                                            <option value="under_review">
                                                {copy(
                                                    'Under review',
                                                    'পর্যালোচনাধীন',
                                                )}
                                            </option>
                                            <option value="approved">
                                                {copy('Approved', 'অনুমোদিত')}
                                            </option>
                                            <option value="rejected">
                                                {copy('Rejected', 'বাতিল')}
                                            </option>
                                        </SelectInput>
                                    </Field>

                                    <Field
                                        label={copy(
                                            'Office remarks',
                                            'অফিস মন্তব্য',
                                        )}
                                        htmlFor="remarks"
                                        error={errors.remarks}
                                        className="sm:col-span-2 lg:col-span-3"
                                    >
                                        <TextArea
                                            id="remarks"
                                            value={form.remarks}
                                            onChange={(e) =>
                                                updateField(
                                                    'remarks',
                                                    e.target.value,
                                                )
                                            }
                                            rows={2}
                                            placeholder={copy(
                                                'Verification notes or interview feedback',
                                                'যাচাইকরণ বা ইন্টারভিউয়ের মন্তব্য',
                                            )}
                                            invalid={!!errors.remarks}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Sticky action bar */}
                    <div className="sticky bottom-4 z-20 mt-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
                        <div className="flex items-center justify-between gap-3">
                            {step === 0 ? (
                                <Link
                                    href="/admin/admissions"
                                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                                >
                                    {copy('Cancel', 'বাতিল')}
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
                                    {copy('Back', 'পেছনে')}
                                </button>
                            )}

                            <div className="flex items-center gap-2">
                                <span className="hidden text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
                                    {copy('Step', 'ধাপ')} {step + 1}{' '}
                                    {copy('of', 'এর')} {STEPS.length}
                                </span>

                                {step < STEPS.length - 1 ? (
                                    <button
                                        type="submit"
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                                    >
                                        {copy('Next', 'পরবর্তী')}
                                        <AppIcon
                                            name="chevron-right"
                                            className="h-4 w-4"
                                        />
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <AppIcon
                                            name={saving ? 'refresh' : 'check'}
                                            className={`h-4 w-4 ${
                                                saving ? 'animate-spin' : ''
                                            }`}
                                        />
                                        {saving
                                            ? copy('Saving…', 'সংরক্ষণ হচ্ছে…')
                                            : isEditing
                                              ? copy(
                                                    'Update application',
                                                    'আবেদন হালনাগাদ করুন',
                                                )
                                              : copy(
                                                    'Create application',
                                                    'আবেদন তৈরি করুন',
                                                )}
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
