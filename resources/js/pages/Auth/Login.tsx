import React, { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useI18n } from '@/composables/useI18n';
import AppIcon from '@/components/AppIcon';
import AppLogo from '@/components/AppLogo';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import ThemeToggle from '@/components/ThemeToggle';

interface PublicSchool {
    name_en?: string | null;
    name_bn?: string | null;
    eiin_number?: string | number | null;
    logo_url?: string | null;
    phone?: string | null;
    email?: string | null;
    office_hours?: string | null;
}

const demoAccounts = [
    {
        role: 'Admin',
        phone: '01711000000',
        password: 'password',
        dot: 'bg-rose-500',
    },
    {
        role: 'Headmaster',
        phone: '01711000001',
        password: 'password',
        dot: 'bg-violet-500',
    },
    {
        role: 'Teacher',
        phone: '01711000002',
        password: 'password',
        dot: 'bg-emerald-500',
    },
    {
        role: 'Student',
        phone: '01711000003',
        password: 'password',
        dot: 'bg-sky-500',
    },
    {
        role: 'Staff',
        phone: '01711000004',
        password: 'password',
        dot: 'bg-slate-400',
    },
    {
        role: 'Parent / Guardian',
        phone: '01711000005',
        password: 'password',
        dot: 'bg-amber-500',
    },
];

const portalDirectory = [
    { role: 'Students', scope: 'Results, admit cards & attendance' },
    { role: 'Guardians', scope: 'Fee invoices & progress reports' },
    { role: 'Teachers', scope: 'Marks entry, routines & papers' },
    { role: 'Administration', scope: 'Admissions & academic records' },
];

export default function Login() {
    const page = usePage();
    const props = page.props as Record<string, unknown>;
    const { t, bi } = useI18n();

    const school = (props.school as PublicSchool) ?? {};
    const schoolName =
        bi(school.name_en, school.name_bn) || 'School Management System';

    const flash = {
        message: (props.flash as { message?: string | null })?.message ?? null,
        error: (props.flash as { error?: string | null })?.error ?? null,
    };

    const [showPassword, setShowPassword] = useState(false);
    const [showDemoAccounts, setShowDemoAccounts] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        phone: '',
        password: '',
        remember: false,
    });

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        post('/login');
    }

    function fillDemo(phone: string, pass: string) {
        setData((prev) => ({
            ...prev,
            phone,
            password: pass,
        }));
    }

    return (
        <div className="min-h-screen bg-white text-slate-900 transition-colors duration-200 lg:flex lg:items-center lg:justify-center lg:bg-[#EEF0F6] lg:p-6 xl:p-10 dark:bg-slate-950 dark:text-slate-100 lg:dark:bg-[#070912]">
            <Head title={t('nav.login')} />

            {/* Framed Architectural Monolith */}
            <div className="flex min-h-screen w-full flex-col bg-white lg:grid lg:min-h-[680px] lg:max-w-[1160px] lg:grid-cols-12 lg:overflow-hidden lg:rounded-3xl lg:border lg:border-slate-200/90 lg:shadow-2xl lg:shadow-slate-900/10 dark:bg-slate-950 lg:dark:border-slate-800/90 lg:dark:shadow-black/60">
                {/* Left Institutional Wing (Desktop) */}
                <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#11132E] p-10 text-white lg:col-span-6 lg:flex xl:p-14">
                    {/* Embossed Seal Watermark (Solid vector strokes, no grid or gradient) */}
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 400 400"
                        fill="none"
                        className="pointer-events-none absolute -right-24 -bottom-24 h-[420px] w-[420px] text-white/[0.055]"
                    >
                        <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="200" cy="200" r="154" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
                        <circle cx="200" cy="200" r="112" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="200" cy="200" r="64" stroke="currentColor" strokeWidth="1" />
                        <line x1="200" y1="10" x2="200" y2="390" stroke="currentColor" strokeWidth="1" />
                        <line x1="10" y1="200" x2="390" y2="200" stroke="currentColor" strokeWidth="1" />
                    </svg>

                    {/* Top Crest & EIIN */}
                    <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/12 pb-6">
                        <div className="flex items-center gap-3.5">
                            <AppLogo
                                src={school.logo_url}
                                name={schoolName}
                                size="lg"
                                className="shrink-0 ring-2 ring-amber-400/40"
                            />
                            <div className="h-7 w-px bg-white/15" aria-hidden="true" />
                            <span className="text-xs font-medium tracking-wide text-indigo-200/80">
                                Academic Portal
                            </span>
                        </div>

                        {school.eiin_number && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium tabular-nums text-amber-300">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                EIIN {school.eiin_number}
                            </span>
                        )}
                    </div>

                    {/* Editorial Display Title & Hairline Ledger */}
                    <div className="relative z-10 my-auto py-8">
                        <h2 className="font-serif text-4xl leading-[1.08] font-normal tracking-tight text-white xl:text-[44px]">
                            {schoolName}
                        </h2>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-indigo-200/80">
                            {t('auth.sign_in_subtitle', { school: schoolName })}
                        </p>

                        <div className="mt-8 divide-y divide-white/10 border-y border-white/10">
                            {portalDirectory.map((entry) => (
                                <div
                                    key={entry.role}
                                    className="flex items-baseline justify-between gap-4 py-3 text-sm"
                                >
                                    <span className="font-medium text-white">
                                        {entry.role}
                                    </span>
                                    <span className="text-right text-xs text-indigo-200/70">
                                        {entry.scope}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom Contact Bar */}
                    <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-indigo-200/80">
                        {school.phone && (
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                                <AppIcon name="phone" className="h-3.5 w-3.5 text-amber-400" />
                                <span>{school.phone}</span>
                            </span>
                        )}
                        {school.email && (
                            <span className="inline-flex items-center gap-1.5">
                                <AppIcon name="mail" className="h-3.5 w-3.5 text-amber-400" />
                                <span>{school.email}</span>
                            </span>
                        )}
                        {school.office_hours && (
                            <span className="inline-flex items-center gap-1.5">
                                <AppIcon name="clock" className="h-3.5 w-3.5 text-amber-400" />
                                <span>{school.office_hours}</span>
                            </span>
                        )}
                        {!school.phone && !school.email && !school.office_hours && (
                            <span>Total School Management System</span>
                        )}
                    </div>
                </aside>

                {/* Right Sign-In Wing */}
                <div className="flex flex-1 flex-col justify-between bg-white lg:col-span-6 dark:bg-slate-950">
                    {/* Top Utility Header */}
                    <header className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 sm:px-8 lg:border-b-0 lg:px-12 lg:pt-9 dark:border-slate-800/80">
                        <div className="flex min-w-0 items-center gap-3 lg:hidden">
                            <AppLogo
                                src={school.logo_url}
                                name={schoolName}
                                size="md"
                                className="shrink-0"
                            />
                            <div className="min-w-0">
                                <span className="block truncate font-serif text-lg leading-tight text-slate-900 dark:text-slate-100">
                                    {schoolName}
                                </span>
                                {school.eiin_number && (
                                    <span className="block text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                                        EIIN {school.eiin_number}
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="ml-auto flex shrink-0 items-center gap-2">
                            <LanguageSwitcher variant="dashboard" />
                            <ThemeToggle />
                        </div>
                    </header>

                    {/* Main Form Canvas */}
                    <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
                        <div className="w-full max-w-[390px]">
                            <div className="mb-8">
                                <h1 className="font-serif text-3xl font-normal tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
                                    {t('auth.portal_login')}
                                </h1>
                                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                                    {t('auth.sign_in_title')}
                                </p>
                            </div>

                            {flash.message && (
                                <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                                    {flash.message}
                                </div>
                            )}
                            {flash.error && (
                                <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                                    {flash.error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div>
                                    <label
                                        htmlFor="phone"
                                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                    >
                                        {t('auth.phone')}
                                    </label>
                                    <div className="relative mt-2">
                                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                                            <AppIcon name="phone" className="h-4 w-4" />
                                        </span>
                                        <input
                                            id="phone"
                                            name="phone"
                                            type="tel"
                                            inputMode="tel"
                                            autoComplete="tel"
                                            required
                                            autoFocus
                                            value={data.phone}
                                            onChange={(e) => setData('phone', e.target.value)}
                                            placeholder="017XXXXXXXX"
                                            className={`block h-12 w-full rounded-xl border bg-slate-50/50 pr-4 pl-10 text-sm tabular-nums transition focus:bg-white focus:ring-2 focus:outline-none dark:bg-slate-900/70 dark:text-slate-100 dark:focus:bg-slate-900 ${
                                                errors.phone
                                                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-700'
                                                    : 'border-slate-300 focus:border-[#11132E] focus:ring-[#11132E]/10 dark:border-slate-700 dark:focus:border-accent-500 dark:focus:ring-accent-500/20'
                                            }`}
                                        />
                                    </div>
                                    {errors.phone && (
                                        <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                                            {errors.phone}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                                    >
                                        {t('auth.password')}
                                    </label>
                                    <div className="relative mt-2">
                                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                                            <AppIcon name="lock" className="h-4 w-4" />
                                        </span>
                                        <input
                                            id="password"
                                            name="password"
                                            type={showPassword ? 'text' : 'password'}
                                            autoComplete="current-password"
                                            required
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="••••••••"
                                            className={`block h-12 w-full rounded-xl border bg-slate-50/50 pr-11 pl-10 text-sm transition focus:bg-white focus:ring-2 focus:outline-none dark:bg-slate-900/70 dark:text-slate-100 dark:focus:bg-slate-900 ${
                                                errors.password
                                                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-700'
                                                    : 'border-slate-300 focus:border-[#11132E] focus:ring-[#11132E]/10 dark:border-slate-700 dark:focus:border-accent-500 dark:focus:ring-accent-500/20'
                                            }`}
                                        />
                                        <button
                                            type="button"
                                            className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 transition hover:text-slate-700 dark:hover:text-slate-200"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        >
                                            <AppIcon
                                                name={showPassword ? 'eye-off' : 'eye'}
                                                className="h-4 w-4"
                                            />
                                        </button>
                                    </div>
                                    {errors.password && (
                                        <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-between pt-0.5">
                                    <label className="flex cursor-pointer items-center gap-2.5">
                                        <input
                                            id="remember"
                                            name="remember"
                                            type="checkbox"
                                            checked={data.remember}
                                            onChange={(e) => setData('remember', e.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-[#11132E] focus:ring-[#11132E]/25 dark:border-slate-700 dark:bg-slate-900 dark:text-accent-600"
                                        />
                                        <span className="text-sm text-slate-600 dark:text-slate-400">
                                            {t('auth.remember')}
                                        </span>
                                    </label>
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#11132E] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1c204d] focus:ring-2 focus:ring-[#11132E]/30 focus:ring-offset-2 focus:outline-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-accent-600 dark:hover:bg-accent-500 dark:focus:ring-accent-500/40 dark:focus:ring-offset-slate-950"
                                >
                                    {processing && (
                                        <AppIcon name="clock" className="h-4 w-4 animate-spin" />
                                    )}
                                    <span>{processing ? t('auth.signing_in') : t('auth.sign_in')}</span>
                                </button>
                            </form>

                            {/* Demo Credentials Drawer */}
                            <div className="mt-8 border-t border-slate-200/80 pt-5 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setShowDemoAccounts(!showDemoAccounts)}
                                    className="flex w-full items-center justify-between text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                                >
                                    <span>Quick demo accounts</span>
                                    <AppIcon
                                        name={showDemoAccounts ? 'chevron-up' : 'chevron-down'}
                                        className="h-4 w-4"
                                    />
                                </button>

                                {showDemoAccounts && (
                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        {demoAccounts.map((demo) => {
                                            const isSelected = data.phone === demo.phone;
                                            return (
                                                <button
                                                    key={demo.phone}
                                                    type="button"
                                                    onClick={() => fillDemo(demo.phone, demo.password)}
                                                    className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition ${
                                                        isSelected
                                                            ? 'border-[#11132E] bg-slate-100/90 dark:border-accent-500 dark:bg-accent-950/40'
                                                            : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-slate-700'
                                                    }`}
                                                >
                                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${demo.dot}`}
                                                        />
                                                        {demo.role}
                                                    </span>
                                                    <span className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                                        {demo.phone}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Mobile-only Help Note */}
                            {(school.phone || school.email) && (
                                <p className="mt-6 text-center text-xs text-slate-500 lg:hidden dark:text-slate-400">
                                    {t('auth.trouble')}{' '}
                                    {school.phone && (
                                        <>
                                            {t('auth.at')}{' '}
                                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                {school.phone}
                                            </span>
                                        </>
                                    )}
                                    {school.email && (
                                        <>
                                            {t('auth.or')}{' '}
                                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                                                {school.email}
                                            </span>
                                        </>
                                    )}
                                    .
                                </p>
                            )}
                        </div>
                    </main>

                    <footer className="px-5 py-5 text-center text-xs text-slate-400 sm:px-8 lg:px-12 lg:text-right dark:text-slate-500">
                        &copy; {new Date().getFullYear()} {schoolName}
                    </footer>
                </div>
            </div>
        </div>
    );
}
