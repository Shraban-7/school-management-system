import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';
import type { DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';

export interface QuestionPaperItemData {
    id: number;
    sort_order: number;
    section_label: string | null;
    question_type: string;
    marks: number;
    stem_text: string;
    sub_questions: Array<{ label: string; text: string; marks: number }>;
    options: Record<string, string>;
    correct_answer: string | null;
}

export interface QuestionPaperData {
    id: number;
    title_en: string;
    title_bn: string | null;
    language: string;
    term_label: string | null;
    exam_name_en: string | null;
    exam_name_bn: string | null;
    session_name: string | null;
    subject_name_en: string | null;
    subject_name_bn: string | null;
    subject_code: string | null;
    class_label: string | null;
    time_allowed_minutes: number;
    full_marks: number;
    pass_marks: number | null;
    instructions_en: string | null;
    instructions_bn: string | null;
    status: string;
    print_layout: 'single' | 'two_column';
    items: QuestionPaperItemData[];
}

interface QuestionPaperSheetProps {
    school: SchoolInfo;
    template: DocumentTemplateConfig;
    paper: QuestionPaperData;
    twoColumnOverride?: boolean;
    showAnswers?: boolean;
}

export function QuestionPaperSheet({
    school,
    template,
    paper,
    twoColumnOverride,
    showAnswers = false,
}: QuestionPaperSheetProps) {
    const isModern = template.style === 'modern';
    const isCompact = template.style === 'compact';
    const twoColumn = twoColumnOverride ?? (template.layout_mode === 'two_column' || paper.print_layout === 'two_column');

    const hours = Math.floor(paper.time_allowed_minutes / 60);
    const mins = paper.time_allowed_minutes % 60;
    const durationText =
        hours > 0 ? `${hours} hour${hours > 1 ? 's' : ''}${mins > 0 ? ` ${mins} min` : ''}` : `${mins} minutes`;

    const isDraft = !['approved', 'printed'].includes(paper.status);
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const subjBn = distinctBn(paper.subject_name_en, paper.subject_name_bn);

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`relative overflow-hidden rounded-xl border bg-white text-slate-900 ${
                isCompact ? 'p-4 sm:p-5' : 'p-4 sm:p-8'
            } shadow-sm print:border-0 print:p-2 print:shadow-none`}
        >
            {isDraft && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06]">
                    <span className="-rotate-[28deg] text-6xl font-black tracking-widest text-rose-700 uppercase">
                        {paper.status.replace('_', ' ')} COPY
                    </span>
                </div>
            )}

            {!isDraft && template.show_watermark && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.035]">
                    {template.show_logo && (
                        <SchoolLogoGraphic
                            logoUrl={school.logo_url}
                            schoolName={school.name_en}
                            className="h-28 w-28 object-contain"
                        />
                    )}
                    {school.name_en && (
                        <span className="-rotate-12 text-center text-3xl font-black tracking-widest uppercase">
                            {school.name_en}
                        </span>
                    )}
                </div>
            )}

            <header
                style={{ borderBottomColor: template.accent_color }}
                className="relative border-b-2 pb-3 text-center"
            >
                {isModern && (
                    <div
                        style={{ backgroundColor: template.accent_color }}
                        className={`mb-3 text-white ${
                            isCompact
                                ? '-mx-4 -mt-4 px-4 py-3 sm:-mx-5 sm:-mt-5 sm:px-5'
                                : '-mx-4 -mt-4 px-4 py-3 sm:-mx-8 sm:-mt-8 sm:px-8'
                        }`}
                    >
                        <div className="flex items-center justify-center gap-2.5">
                            {template.show_logo && (
                                <div className="rounded bg-white p-0.5">
                                    <SchoolLogoGraphic
                                        logoUrl={school.logo_url}
                                        schoolName={school.name_en}
                                        className="h-10 w-10 object-contain"
                                    />
                                </div>
                            )}
                            <div>
                                <h1 className="text-xl font-extrabold">{school.name_en || 'Institution Name'}</h1>
                                {template.show_bilingual && schoolNameBn && (
                                    <p className="text-xs opacity-90">{schoolNameBn}</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {!isModern && (
                    <div className="flex flex-col items-center">
                        {template.show_logo && (
                            <SchoolLogoGraphic
                                logoUrl={school.logo_url}
                                schoolName={school.name_en}
                                className="mb-1.5 h-12 w-12 object-contain"
                            />
                        )}
                        <h1 style={{ color: template.accent_color }} className="text-xl font-extrabold">
                            {school.name_en || 'Institution Name'}
                        </h1>
                        {template.show_bilingual && schoolNameBn && (
                            <p className="text-sm font-bold text-slate-800">{schoolNameBn}</p>
                        )}
                    </div>
                )}

                <p className="text-xs font-semibold text-slate-700">
                    {paper.term_label || paper.exam_name_en || template.header_title_en}
                    {paper.session_name ? ` — ${paper.session_name}` : ''}
                </p>

                <div className="mt-1 text-base font-bold text-slate-950">
                    Class: {paper.class_label || '—'} • Subject: {paper.subject_name_en || '—'}{' '}
                    {template.show_bilingual && subjBn ? `(${subjBn})` : ''}
                    {paper.subject_code ? ` [${paper.subject_code}]` : ''}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 pt-2 text-xs font-bold text-slate-800">
                    <span>Time: {durationText}</span>
                    <span>{paper.title_bn || paper.title_en}</span>
                    <span>Full Marks: {paper.full_marks}</span>
                </div>

                {(paper.instructions_bn || paper.instructions_en || template.sub_header_en) && (
                    <p className="mt-2 text-[11px] italic text-slate-700">
                        {(paper.language === 'en'
                            ? paper.instructions_en
                            : paper.instructions_bn || paper.instructions_en) ||
                            template.sub_header_en}
                    </p>
                )}
            </header>

            <div className={`relative mt-5 space-y-4 text-sm leading-relaxed text-slate-900 ${twoColumn ? 'sm:columns-2 sm:gap-8 print:columns-2' : ''}`}>
                {paper.items.map((item, idx) => {
                    const prevSection = idx > 0 ? paper.items[idx - 1].section_label : null;
                    const showSectionHeader = item.section_label && item.section_label !== prevSection;

                    return (
                        <div key={item.id || idx} className="print-avoid-break break-inside-avoid">
                            {showSectionHeader && (
                                <div className="mb-2 border-b border-slate-400 pb-1 text-center text-xs font-extrabold tracking-wide uppercase">
                                    {item.section_label}
                                </div>
                            )}

                            <div className="flex items-start justify-between gap-3">
                                <div className="flex-1">
                                    <span className="mr-1.5 font-bold">{idx + 1}.</span>
                                    <span className="whitespace-pre-line">{item.stem_text}</span>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-bold">[{item.marks}]</span>
                            </div>

                            {item.question_type === 'cq' && item.sub_questions.length > 0 && (
                                <div className="mt-1.5 space-y-1 pl-6 text-xs sm:text-sm">
                                    {item.sub_questions.map((sub, si) => (
                                        <div key={si} className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="mr-1.5 font-bold">{sub.label})</span>
                                                <span>{sub.text}</span>
                                            </div>
                                            <span className="shrink-0 font-mono text-xs font-semibold">{sub.marks}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {item.question_type === 'mcq' && Object.keys(item.options || {}).length > 0 && (
                                <div className="mt-1.5 grid grid-cols-1 gap-x-4 gap-y-1 pl-4 text-xs sm:grid-cols-2 sm:pl-6 sm:text-sm">
                                    {Object.entries(item.options).map(([optKey, optVal]) => (
                                        <div key={optKey}>
                                            <span className="mr-1 font-bold">{optKey})</span>
                                            <span>{optVal}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {showAnswers && item.correct_answer && (
                                <div className="mt-1.5 pl-6 text-xs font-semibold text-emerald-700">
                                    Answer / Key: {item.correct_answer}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {(template.body_text_en || template.show_seal) && (
                <footer className="relative mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[10px] text-slate-500">
                    <span>
                        {template.body_text_en}{' '}
                        {template.show_bilingual && template.body_text_bn ? `• ${template.body_text_bn}` : ''}
                    </span>
                    {template.show_seal && <OfficialSealStamp school={school} accentColor={template.accent_color} compact />}
                    <span>{template.right_signature_label}</span>
                </footer>
            )}
        </article>
    );
}
