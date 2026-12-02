import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    sidebar: SidebarConfig;
    genders: string[];
    designations: string[];
}

export default function TeachersCreate({ sidebar, genders, designations }: Props) {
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
        is_active: false,
    });

    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});

    function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] ?? null;
        setPhotoFile(file);
        if (file) {
            setPhotoPreview(URL.createObjectURL(file));
        } else {
            setPhotoPreview(null);
        }
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        router.post(
            '/admin/teachers',
            {
                ...form,
                photo: photoFile,
                is_active: form.is_active ? 1 : 0,
            },
            {
                forceFormData: true,
                onError: (err) => {
                    setErrors(err);
                },
            },
        );
    }

    return (
        <DashboardLayout>
            <Head title="Create Teacher" />

            <div className="space-y-6">
                <header className="flex items-center gap-4">
                    <Link
                        href="/admin/teachers"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                        <AppIcon name="arrow-left" className="h-5 w-5" />
                    </Link>
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase dark:text-slate-400">
                            Management
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
                            Create teacher
                        </h1>
                    </div>
                </header>

                {flash && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                        {flash}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-8">
                    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                            Personal information
                        </h2>

                        {/* Optional Teacher Photo */}
                        <div className="mb-6 flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-700 dark:bg-slate-900">
                                {photoPreview ? (
                                    <img
                                        src={photoPreview}
                                        alt="Teacher photo preview"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <span className="text-xs font-medium text-slate-400">No Photo</span>
                                )}
                            </div>
                            <div className="flex-1 space-y-1.5">
                                <label
                                    htmlFor="teacher_photo"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Teacher Photo <span className="text-xs font-normal text-slate-400">(Optional)</span>
                                </label>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Used on Teacher List and Teacher Profile. JPG, PNG, or WebP up to 2MB.
                                </p>
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <input
                                        id="teacher_photo"
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoChange}
                                        className="block w-full max-w-xs text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-accent-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-accent-700 hover:file:bg-accent-100 dark:text-slate-300 dark:file:bg-accent-950/50 dark:file:text-accent-300"
                                    />
                                    {photoPreview && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setPhotoFile(null);
                                                setPhotoPreview(null);
                                            }}
                                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-950/30"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                                {errors.photo && (
                                    <p className="text-xs text-rose-500">{errors.photo}</p>
                                )}
                            </div>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="name_en"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Name (English) <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="name_en"
                                    value={form.name_en}
                                    onChange={(e) =>
                                        setForm({ ...form, name_en: e.target.value })
                                    }
                                    type="text"
                                    className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                                        errors.name_en
                                            ? 'border-rose-500 dark:border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                />
                                {errors.name_en && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.name_en}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="name_bn"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Name (Bangla) <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="name_bn"
                                    value={form.name_bn}
                                    onChange={(e) =>
                                        setForm({ ...form, name_bn: e.target.value })
                                    }
                                    type="text"
                                    className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                                        errors.name_bn
                                            ? 'border-rose-500 dark:border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                />
                                {errors.name_bn && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.name_bn}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="gender"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Gender <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    id="gender"
                                    value={form.gender}
                                    onChange={(e) =>
                                        setForm({ ...form, gender: e.target.value })
                                    }
                                    className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                                        errors.gender
                                            ? 'border-rose-500 dark:border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <option value="" disabled>
                                        Select gender
                                    </option>
                                    {genders.map((g) => (
                                        <option key={g} value={g}>
                                            {g}
                                        </option>
                                    ))}
                                </select>
                                {errors.gender && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.gender}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="date_of_birth"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Date of birth
                                </label>
                                <input
                                    id="date_of_birth"
                                    value={form.date_of_birth}
                                    onChange={(e) =>
                                        setForm({ ...form, date_of_birth: e.target.value })
                                    }
                                    type="date"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.date_of_birth && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.date_of_birth}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="religion"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Religion
                                </label>
                                <input
                                    id="religion"
                                    value={form.religion}
                                    onChange={(e) =>
                                        setForm({ ...form, religion: e.target.value })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.religion && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.religion}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="mobile"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Mobile <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    id="mobile"
                                    value={form.mobile}
                                    onChange={(e) =>
                                        setForm({ ...form, mobile: e.target.value })
                                    }
                                    type="text"
                                    className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                                        errors.mobile
                                            ? 'border-rose-500 dark:border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                />
                                {errors.mobile && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.mobile}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Email
                                </label>
                                <input
                                    id="email"
                                    value={form.email}
                                    onChange={(e) =>
                                        setForm({ ...form, email: e.target.value })
                                    }
                                    type="email"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.email && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="nid_number"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    NID number
                                </label>
                                <input
                                    id="nid_number"
                                    value={form.nid_number}
                                    onChange={(e) =>
                                        setForm({ ...form, nid_number: e.target.value })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.nid_number && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.nid_number}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="father_name"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Father's name
                                </label>
                                <input
                                    id="father_name"
                                    value={form.father_name}
                                    onChange={(e) =>
                                        setForm({ ...form, father_name: e.target.value })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.father_name && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.father_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="mother_name"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Mother's name
                                </label>
                                <input
                                    id="mother_name"
                                    value={form.mother_name}
                                    onChange={(e) =>
                                        setForm({ ...form, mother_name: e.target.value })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.mother_name && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.mother_name}
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
                            Employment &amp; academic details
                        </h2>

                        <div className="grid gap-6 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="designation"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Designation <span className="text-rose-500">*</span>
                                </label>
                                <select
                                    id="designation"
                                    value={form.designation}
                                    onChange={(e) =>
                                        setForm({ ...form, designation: e.target.value })
                                    }
                                    className={`mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                                        errors.designation
                                            ? 'border-rose-500 dark:border-rose-500'
                                            : 'border-slate-200 dark:border-slate-700'
                                    }`}
                                >
                                    <option value="" disabled>
                                        Select designation
                                    </option>
                                    {designations.map((d) => (
                                        <option key={d} value={d}>
                                            {d}
                                        </option>
                                    ))}
                                </select>
                                {errors.designation && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.designation}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="qualification"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Qualification
                                </label>
                                <input
                                    id="qualification"
                                    value={form.qualification}
                                    onChange={(e) =>
                                        setForm({ ...form, qualification: e.target.value })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.qualification && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.qualification}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="subject_specialization"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Subject specialization
                                </label>
                                <input
                                    id="subject_specialization"
                                    value={form.subject_specialization}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            subject_specialization: e.target.value,
                                        })
                                    }
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.subject_specialization && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.subject_specialization}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="joining_date"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Joining date
                                </label>
                                <input
                                    id="joining_date"
                                    value={form.joining_date}
                                    onChange={(e) =>
                                        setForm({ ...form, joining_date: e.target.value })
                                    }
                                    type="date"
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.joining_date && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.joining_date}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="address_present"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Present address
                                </label>
                                <textarea
                                    id="address_present"
                                    value={form.address_present}
                                    onChange={(e) =>
                                        setForm({ ...form, address_present: e.target.value })
                                    }
                                    rows={3}
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.address_present && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.address_present}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="address_permanent"
                                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Permanent address
                                </label>
                                <textarea
                                    id="address_permanent"
                                    value={form.address_permanent}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            address_permanent: e.target.value,
                                        })
                                    }
                                    rows={3}
                                    className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                {errors.address_permanent && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.address_permanent}
                                    </p>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                <input
                                    id="is_active"
                                    checked={form.is_active}
                                    onChange={(e) =>
                                        setForm({ ...form, is_active: e.target.checked })
                                    }
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-slate-300 text-accent-600 focus:ring-accent-500 dark:border-slate-600"
                                />
                                <label
                                    htmlFor="is_active"
                                    className="text-sm font-medium text-slate-700 dark:text-slate-300"
                                >
                                    Active teacher
                                </label>
                            </div>
                        </div>
                    </section>

                    <div className="flex items-center gap-3">
                        <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-md bg-accent-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-700"
                        >
                            <AppIcon name="check" className="h-4 w-4" />
                            Create teacher
                        </button>
                        <Link
                            href="/admin/teachers"
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </DashboardLayout>
    );
}
