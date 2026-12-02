import { Head, Link, usePage } from '@inertiajs/react';
import type { SchoolInfo } from '@/components/DocumentBranding';
import {
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplateConfig,
} from '@/components/DocumentTemplateTypes';
import { SeatPlanSheet, type SeatPlanStudentItem } from '@/components/SeatPlanSheet';

interface Props {
    school?: SchoolInfo;
    template?: DocumentTemplateConfig;
    exam: { id: number; name_en: string; name_bn?: string | null } | null;
    students: SeatPlanStudentItem[];
}

export default function SeatPlanPrint({ school, template, exam, students }: Props) {
    const sharedSchool = (usePage().props as { school?: SchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_DOCUMENT_TEMPLATES.seat_plan;

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`Seat Plan — ${exam?.name_en ?? 'Examination'}`} />

            <div className="no-print mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="min-w-0">
                    <Link href="/admin/exams/schedules" className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back to Exam Schedules
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Template: {effectiveTemplate.name || 'Default'} • {students.length} Seat Allocation(s)
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto"
                >
                    Print / Save Seat Plan PDF
                </button>
            </div>

            <div className="mx-auto max-w-5xl">
                <SeatPlanSheet
                    school={effectiveSchool}
                    exam={exam}
                    template={effectiveTemplate}
                    students={students}
                />
            </div>
        </div>
    );
}
