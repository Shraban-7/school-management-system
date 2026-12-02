import { Head, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import { ClassRoutineSheet, type RoutineSlotItem } from '@/components/ClassRoutineSheet';
import type { SchoolInfo } from '@/components/DocumentBranding';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface Props {
    school?: SchoolInfo;
    template?: DocumentTemplateConfig;
    title: string;
    subtitle: string;
    children?: Array<{ id: number; name_en: string; class_label: string }>;
    selectedChildId?: number | null;
    routines: RoutineSlotItem[];
    weekDays: string[];
    sidebar: SidebarConfig;
}

export default function RoutineView({
    school,
    template,
    title,
    subtitle,
    children = [],
    selectedChildId,
    routines,
    weekDays,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const sharedSchool = (usePage().props as { school?: SchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_DOCUMENT_TEMPLATES.class_routine;

    return (
        <DashboardLayout>
            <Head title={title} />

            <div className="space-y-6">
                <header className="no-print flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{title}</h1>
                        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {children.length > 1 && (
                            <select
                                value={selectedChildId ?? ''}
                                onChange={(e) => router.get('/parent/routine', { student_id: e.target.value })}
                                className="h-9 max-w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                {children.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name_en} ({c.class_label})
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Print Routine
                        </button>
                    </div>
                </header>

                <ClassRoutineSheet
                    school={effectiveSchool}
                    template={effectiveTemplate}
                    titleLabel={title}
                    subtitleLabel={subtitle}
                    routines={routines}
                    weekDays={weekDays}
                />
            </div>
        </DashboardLayout>
    );
}
