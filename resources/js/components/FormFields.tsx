import React from 'react';
import AppIcon from '@/components/AppIcon';

const inputBase =
    'mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-accent-500 focus:ring-2 focus:ring-accent-500/20 focus:outline-none dark:bg-slate-950 dark:text-slate-100';

export function inputClass(invalid?: boolean): string {
    return `${inputBase} ${
        invalid
            ? 'border-rose-400 dark:border-rose-500'
            : 'border-slate-200 dark:border-slate-700'
    }`;
}

export function TextInput({
    invalid,
    className,
    ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
    return (
        <input
            {...props}
            className={`${inputClass(invalid)} ${className ?? ''}`}
        />
    );
}

export function SelectInput({
    invalid,
    className,
    ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
    return (
        <select
            {...props}
            className={`${inputClass(invalid)} ${className ?? ''}`}
        />
    );
}

export function TextArea({
    invalid,
    className,
    ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
    return (
        <textarea
            {...props}
            className={`${inputClass(invalid)} ${className ?? ''}`}
        />
    );
}

interface FieldProps {
    label: string;
    htmlFor: string;
    required?: boolean;
    error?: string;
    className?: string;
    children: React.ReactNode;
}

export function Field({
    label,
    htmlFor,
    required,
    error,
    className,
    children,
}: FieldProps) {
    return (
        <div className={className}>
            <label
                htmlFor={htmlFor}
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
                {label}
                {required && <span className="ml-0.5 text-rose-500">*</span>}
            </label>
            {children}
            {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
        </div>
    );
}

export function SubHeading({
    icon,
    title,
    description,
}: {
    icon: string;
    title: string;
    description?: string;
}) {
    return (
        <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <AppIcon name={icon} className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {title}
                </h3>
                {description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {description}
                    </p>
                )}
            </div>
        </div>
    );
}

export function SectionHeader({
    icon,
    title,
    description,
}: {
    icon: string;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-50 text-accent-600 dark:bg-accent-950/50 dark:text-accent-300">
                <AppIcon name={icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            </div>
        </div>
    );
}
