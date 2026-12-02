import { Head, Link, usePage } from '@inertiajs/react';
import {
    AdmitCardSheet,
    type AdmitCardData,
    type AdmitExamInfo,
    type AdmitSchoolInfo,
    type AdmitTemplateConfig,
} from '@/components/AdmitCardSheet';

interface Props {
    school?: AdmitSchoolInfo;
    exam: AdmitExamInfo;
    template: AdmitTemplateConfig;
    cards: AdmitCardData[];
    backUrl: string;
}

export default function AdmitCardPrint({ school, exam, template, cards, backUrl }: Props) {
    const sharedSchool = (usePage().props as { school?: AdmitSchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const perPage = template.cards_per_page === 2 ? 2 : 1;

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`${template.header_title_en} — ${exam.name_en}`} />

            <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="min-w-0">
                    <Link href={backUrl} className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Template: {template.name || 'Default'} • {cards.length} Admit Card(s) • Choose &quot;Save as PDF&quot; in your print dialog for crisp Bangla &amp; English output.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto"
                >
                    Print / Save as PDF
                </button>
            </div>

            <div className="mx-auto max-w-4xl space-y-6 print:space-y-4">
                {cards.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                        No admit cards available for this selection.
                    </div>
                ) : (
                    cards.map((card, index) => {
                        const needsBreak = (index + 1) % perPage === 0 && index + 1 < cards.length;
                        const compact = perPage === 2;

                        return (
                            <AdmitCardSheet
                                key={card.student_id}
                                school={effectiveSchool}
                                exam={exam}
                                template={template}
                                card={card}
                                compact={compact}
                                needsPageBreak={needsBreak}
                            />
                        );
                    })
                )}
            </div>
        </div>
    );
}
