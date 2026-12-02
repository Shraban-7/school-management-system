import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';
import type { DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';

export interface SeatPlanStudentItem {
    id: number;
    roll_number: string;
    name_en: string;
    name_bn?: string | null;
    class_label: string;
    room_number: string;
    seat_label: string;
}

interface SeatPlanSheetProps {
    school: SchoolInfo;
    exam: { id?: number; name_en: string; name_bn?: string | null } | null;
    template: DocumentTemplateConfig;
    students: SeatPlanStudentItem[];
}

export function SeatPlanSheet({ school, exam, template, students }: SeatPlanSheetProps) {
    const isModern = template.style === 'modern';
    const isCompact = template.style === 'compact';
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const examNameBn = distinctBn(exam?.name_en, exam?.name_bn);

    const gridCols =
        template.cards_per_row === 2
            ? 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
            : template.cards_per_row === 4
              ? 'grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-4 print:grid-cols-4'
              : 'grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 print:grid-cols-3';

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`relative overflow-hidden rounded-xl border-2 bg-white text-slate-900 ${
                isCompact ? 'p-3.5 sm:p-5' : 'p-4 sm:p-7'
            } shadow-sm print:shadow-none`}
        >
            {template.show_watermark && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.04]">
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

            {isModern ? (
                <header
                    style={{ backgroundColor: template.accent_color }}
                    className={`relative mb-5 flex flex-wrap items-center justify-between gap-3 text-white ${
                        isCompact
                            ? '-mx-3.5 -mt-3.5 px-3.5 py-3.5 sm:-mx-5 sm:-mt-5 sm:px-5 sm:py-4'
                            : '-mx-4 -mt-4 px-4 py-3.5 sm:-mx-7 sm:-mt-7 sm:px-7 sm:py-4'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        {template.show_logo && (
                            <div className="rounded-lg bg-white p-1">
                                <SchoolLogoGraphic
                                    logoUrl={school.logo_url}
                                    schoolName={school.name_en}
                                    className="h-11 w-11 object-contain"
                                />
                            </div>
                        )}
                        <div>
                            <h1 className="text-xl font-extrabold">{school.name_en || 'Institution Name'}</h1>
                            {template.show_bilingual && schoolNameBn && (
                                <p className="text-xs opacity-90">{schoolNameBn}</p>
                            )}
                            <p className="text-[11px] opacity-80">
                                {school.address} {school.eiin_number ? `• EIIN: ${school.eiin_number}` : ''}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="rounded bg-white/15 px-3 py-1 text-xs font-extrabold uppercase">
                            {template.header_title_en}
                        </div>
                        {template.show_bilingual && template.header_title_bn && (
                            <div className="mt-0.5 text-[11px] opacity-90">{template.header_title_bn}</div>
                        )}
                    </div>
                </header>
            ) : (
                <header
                    style={{ borderBottomColor: template.accent_color }}
                    className="relative border-b-2 pb-4 text-center"
                >
                    {template.show_logo && (
                        <div className="mb-1.5 flex justify-center">
                            <SchoolLogoGraphic
                                logoUrl={school.logo_url}
                                schoolName={school.name_en}
                                className="h-12 w-12 object-contain"
                            />
                        </div>
                    )}
                    <h1 style={{ color: template.accent_color }} className="text-2xl font-bold">
                        {school.name_en || 'Institution Name'}
                    </h1>
                    {template.show_bilingual && schoolNameBn && (
                        <p className="text-base font-semibold text-slate-700">{schoolNameBn}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-600">
                        {school.address} {school.eiin_number ? `• EIIN: ${school.eiin_number}` : ''}
                    </p>
                    <div
                        style={{ borderColor: template.accent_color, color: template.accent_color }}
                        className="mt-3 inline-block rounded border px-4 py-1 text-sm font-bold uppercase"
                    >
                        {template.header_title_en}
                        {template.show_bilingual && template.header_title_bn ? ` (${template.header_title_bn})` : ''}
                        {' — '}
                        {exam?.name_en ?? 'Examination'}
                        {template.show_bilingual && examNameBn ? ` (${examNameBn})` : ''}
                    </div>
                </header>
            )}

            {isModern && exam && (
                <div className="relative mb-4 rounded bg-slate-100 px-3 py-1.5 text-center text-xs font-bold text-slate-800">
                    {exam.name_en}
                    {template.show_bilingual && examNameBn ? ` (${examNameBn})` : ''}
                    {template.sub_header_en ? ` • ${template.sub_header_en}` : ''}
                </div>
            )}

            <div className={`relative mt-5 grid gap-3 ${gridCols}`}>
                {students.map((st) => {
                    const stBn = distinctBn(st.name_en, st.name_bn);
                    return (
                        <div
                            key={st.id}
                            style={{ borderColor: template.accent_color }}
                            className="print-avoid-break rounded-lg border border-dashed bg-white/95 p-3 text-xs"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                                <span className="font-bold text-slate-900">Roll: {st.roll_number}</span>
                                <span
                                    style={{ backgroundColor: template.accent_color }}
                                    className="rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-white"
                                >
                                    {st.seat_label}
                                </span>
                            </div>
                            <div className="mt-1.5 font-semibold text-slate-900">{st.name_en}</div>
                            {template.show_bilingual && stBn && <div className="text-[11px] text-slate-600">{stBn}</div>}
                            <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                                <span>{st.class_label}</span>
                                <span>Room: {st.room_number}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {template.body_text_en && (
                <p className="relative mt-4 text-center text-[11px] text-slate-500">{template.body_text_en}</p>
            )}

            <footer className="relative mt-8 flex flex-wrap items-end justify-between gap-3 text-center text-xs sm:flex-nowrap sm:gap-4">
                <div className="min-w-[6.5rem] flex-1 max-w-[11rem] border-t border-slate-800 pt-1 font-semibold">
                    {template.left_signature_label}
                </div>
                {template.show_seal && (
                    <OfficialSealStamp school={school} accentColor={template.accent_color} compact />
                )}
                <div className="min-w-[7rem] flex-1 max-w-[12rem]">
                    {school.headmaster_name_en && (
                        <div className="mb-0.5 text-[10px] font-medium text-slate-700">{school.headmaster_name_en}</div>
                    )}
                    <div className="border-t border-slate-800 pt-1 font-semibold">
                        {template.right_signature_label}
                    </div>
                </div>
            </footer>
        </article>
    );
}
