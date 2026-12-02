import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import {
    AdmitCardSheet,
    type AdmitCardData,
    type AdmitExamInfo,
    type AdmitSchoolInfo,
    type AdmitTemplateConfig,
} from '@/components/AdmitCardSheet';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface ChildItem {
    id: number;
    name_en: string;
    name_bn?: string | null;
    roll_number: string;
    class_label: string | null;
    due_balance: number;
    fee_cleared: boolean;
}

type ExamItem = AdmitExamInfo & {
    id: number;
    exam_type: string;
    start_date: string | null;
};

interface Props {
    school?: AdmitSchoolInfo;
    template?: AdmitTemplateConfig;
    children: ChildItem[];
    exams: ExamItem[];
    previewCards?: Record<string, AdmitCardData | null>;
    requireFeeClearance: boolean;
    sidebar: SidebarConfig;
}

export default function ParentAdmitCards({
    school,
    template,
    children,
    exams,
    previewCards = {},
    requireFeeClearance,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { school?: AdmitSchoolInfo };
    const effectiveSchool = school ?? pageProps.school;

    const [previewTarget, setPreviewTarget] = useState<{
        child: ChildItem;
        exam: ExamItem;
        card: AdmitCardData;
    } | null>(null);

    return (
        <DashboardLayout>
            <Head title="Children Admit Cards" />
            <div className="space-y-6">
                <header>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                        Children Exam Admit Cards (প্রবেশপত্র)
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Preview and print official examination admit cards for your linked children.
                    </p>
                </header>

                {children.map((child) => {
                    const blocked = Boolean(requireFeeClearance && !child.fee_cleared);

                    return (
                        <section key={child.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                        {child.name_en} {child.name_bn ? `(${child.name_bn})` : ''}
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Roll: {child.roll_number} • {child.class_label}
                                    </p>
                                </div>
                                {child.fee_cleared ? (
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                        Fees Cleared
                                    </span>
                                ) : (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                        ৳{child.due_balance.toLocaleString()} Due
                                    </span>
                                )}
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {exams.map((exam) => {
                                    const previewCard = !blocked ? previewCards[`${child.id}-${exam.id}`] ?? null : null;

                                    return (
                                        <div key={exam.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                                            <div className="text-[11px] font-semibold text-accent-600 uppercase">{exam.exam_type}</div>
                                            <div className="font-semibold text-slate-900 dark:text-slate-100">{exam.name_en}</div>
                                            <div className="mt-1 text-xs text-slate-500">Starts: {exam.start_date || 'TBA'}</div>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                {blocked ? (
                                                    <span className="text-xs font-medium text-amber-700">Clear pending dues to print</span>
                                                ) : (
                                                    <>
                                                        {effectiveSchool && template && previewCard && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setPreviewTarget({ child, exam, card: previewCard })}
                                                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                                            >
                                                                <AppIcon name="eye" className="h-3.5 w-3.5" />
                                                                Preview
                                                            </button>
                                                        )}
                                                        <Link
                                                            href={`/parent/children/${child.id}/admit-cards/${exam.id}/print`}
                                                            className="inline-flex items-center gap-1 rounded-md bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700"
                                                        >
                                                            <AppIcon name="download" className="h-3.5 w-3.5" />
                                                            View / Print
                                                        </Link>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    );
                })}
            </div>

            {previewTarget && effectiveSchool && template && !(requireFeeClearance && !previewTarget.child.fee_cleared) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Admit Card Preview — {previewTarget.child.name_en} ({previewTarget.exam.name_en})
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Roll {previewTarget.child.roll_number} • {previewTarget.child.class_label}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/parent/children/${previewTarget.child.id}/admit-cards/${previewTarget.exam.id}/print`}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-700 sm:px-3.5 sm:py-2"
                                >
                                    <AppIcon name="download" className="h-3.5 w-3.5" />
                                    Print Admit Card
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setPreviewTarget(null)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:py-2 dark:border-slate-700 dark:text-slate-200"
                                >
                                    <AppIcon name="close" className="h-3.5 w-3.5" />
                                    Close
                                </button>
                            </div>
                        </div>
                        <div className="overflow-auto bg-slate-100 p-3 sm:p-6 dark:bg-slate-950">
                            <div className="mx-auto w-full max-w-4xl">
                                <AdmitCardSheet
                                    school={effectiveSchool}
                                    exam={previewTarget.exam}
                                    template={template}
                                    card={previewTarget.card}
                                    compact={template.cards_per_page === 2}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
