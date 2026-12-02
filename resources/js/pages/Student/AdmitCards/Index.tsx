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

type ExamItem = AdmitExamInfo & {
    id: number;
    exam_type: string;
    start_date: string | null;
};

interface Props {
    school?: AdmitSchoolInfo;
    template?: AdmitTemplateConfig;
    student: {
        id: number;
        name_en: string;
        roll_number: string;
        class_label: string | null;
        due_balance: number;
        fee_cleared: boolean;
    } | null;
    exams: ExamItem[];
    previewCardsByExam?: Record<string, AdmitCardData | null>;
    requireFeeClearance: boolean;
    sidebar: SidebarConfig;
}

export default function StudentAdmitCards({
    school,
    template,
    student,
    exams,
    previewCardsByExam = {},
    requireFeeClearance,
    sidebar,
}: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const pageProps = usePage().props as { school?: AdmitSchoolInfo };
    const effectiveSchool = school ?? pageProps.school;

    const blocked = Boolean(requireFeeClearance && student && !student.fee_cleared);
    const [previewTarget, setPreviewTarget] = useState<{ exam: ExamItem; card: AdmitCardData } | null>(null);

    return (
        <DashboardLayout>
            <Head title="My Admit Cards" />
            <div className="space-y-6">
                <header>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                        Exam Admit Cards (প্রবেশপত্র)
                    </h1>
                    {student && (
                        <p className="mt-1 text-sm text-slate-500">
                            {student.name_en} • Roll {student.roll_number} • {student.class_label}
                        </p>
                    )}
                </header>

                {blocked && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                        You have ৳{student?.due_balance.toLocaleString()} pending school fees. Please clear dues at the accounts office to unlock Admit Card preview and printing.
                    </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {exams.map((exam) => {
                        const previewCard = !blocked ? previewCardsByExam[String(exam.id)] ?? null : null;

                        return (
                            <div key={exam.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                                <div className="text-xs font-semibold text-accent-600 uppercase">{exam.exam_type}</div>
                                <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">{exam.name_en}</h2>
                                {exam.name_bn && <p className="text-xs text-slate-500">{exam.name_bn}</p>}
                                <p className="mt-2 text-xs text-slate-500">
                                    Session: {exam.session_name || '—'} • Starts: {exam.start_date || 'TBA'}
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {blocked ? (
                                        <span className="inline-flex items-center rounded-md bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-400">
                                            Locked (Fee Due)
                                        </span>
                                    ) : (
                                        <>
                                            {effectiveSchool && template && previewCard && (
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewTarget({ exam, card: previewCard })}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                                                >
                                                    <AppIcon name="eye" className="h-3.5 w-3.5" />
                                                    Preview
                                                </button>
                                            )}
                                            <Link
                                                href={`/student/admit-cards/${exam.id}/print`}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-700"
                                            >
                                                <AppIcon name="download" className="h-3.5 w-3.5" />
                                                View / Print Admit Card
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {previewTarget && effectiveSchool && template && !blocked && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-4">
                    <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                                    Admit Card Preview — {previewTarget.exam.name_en}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {student?.name_en} • Roll {student?.roll_number}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Link
                                    href={`/student/admit-cards/${previewTarget.exam.id}/print`}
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
