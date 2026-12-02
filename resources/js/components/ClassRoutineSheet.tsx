import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';
import type { DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';

export interface RoutineSlotItem {
    id: number;
    day_of_week: string;
    period_number: number;
    start_time: string;
    end_time: string;
    subject_name: string | null;
    subject_name_bn?: string | null;
    class_label?: string | null;
    teacher_name: string | null;
    room_number: string | null;
    shift?: string;
    is_break: boolean;
    break_label: string | null;
}

interface ClassRoutineSheetProps {
    school: SchoolInfo;
    template: DocumentTemplateConfig;
    titleLabel: string;
    subtitleLabel?: string | null;
    routines: RoutineSlotItem[];
    weekDays: string[];
}

export function ClassRoutineSheet({
    school,
    template,
    titleLabel,
    subtitleLabel,
    routines,
    weekDays,
}: ClassRoutineSheetProps) {
    const isModern = template.style === 'modern';
    const isCompact = template.style === 'compact';
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const periods = Array.from(new Set([1, 2, 3, 4, 5, 6, ...routines.map((r) => r.period_number)])).sort(
        (a, b) => a - b,
    );

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`relative overflow-hidden rounded-xl border-2 bg-white text-slate-900 ${
                isCompact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-6'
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
                    className={`relative mb-4 flex flex-wrap items-center justify-between gap-3 text-white ${
                        isCompact
                            ? '-mx-3.5 -mt-3.5 px-3.5 py-3.5 sm:-mx-4 sm:-mt-4 sm:px-4 sm:py-4'
                            : '-mx-4 -mt-4 px-4 py-3.5 sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-4'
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
                            <h2 className="text-lg font-extrabold">{school.name_en || 'Institution Name'}</h2>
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
                    className="relative mb-4 flex flex-wrap items-center justify-between gap-3 border-b-2 pb-3"
                >
                    <div className="flex items-center gap-3">
                        {template.show_logo && (
                            <SchoolLogoGraphic
                                logoUrl={school.logo_url}
                                schoolName={school.name_en}
                                className="h-12 w-12 object-contain"
                            />
                        )}
                        <div>
                            <h2 style={{ color: template.accent_color }} className="text-lg font-extrabold">
                                {school.name_en || 'Institution Name'}
                            </h2>
                            {template.show_bilingual && schoolNameBn && (
                                <p className="text-xs font-semibold text-slate-700">{schoolNameBn}</p>
                            )}
                            <p className="text-[11px] text-slate-600">
                                {school.address} {school.eiin_number ? `• EIIN: ${school.eiin_number}` : ''}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div
                            style={{ backgroundColor: template.accent_color }}
                            className="rounded px-3 py-1 text-xs font-bold text-white uppercase"
                        >
                            {template.header_title_en}
                        </div>
                        {template.show_bilingual && template.header_title_bn && (
                            <div className="mt-0.5 text-[11px] font-semibold text-slate-600">
                                {template.header_title_bn}
                            </div>
                        )}
                    </div>
                </header>
            )}

            <div className="relative mb-3 flex flex-wrap items-center justify-between gap-2 rounded bg-slate-100 px-3 py-1.5 text-xs">
                <strong className="text-slate-900">{titleLabel}</strong>
                {subtitleLabel && <span className="text-slate-600">{subtitleLabel}</span>}
            </div>

            <div className="relative overflow-x-auto">
                <table className="min-w-full border-collapse border border-slate-300 text-xs">
                    <thead className="bg-slate-100 text-left font-bold text-slate-700 uppercase">
                        <tr>
                            <th className="border border-slate-300 px-3 py-2">Day (Sun–Thu)</th>
                            {periods.map((p) => (
                                <th key={p} className="border border-slate-300 px-3 py-2">
                                    Period {p}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {weekDays.map((day) => (
                            <tr key={day}>
                                <td className="border border-slate-300 bg-slate-50 px-3 py-2 font-bold capitalize">
                                    {day}
                                </td>
                                {periods.map((p) => {
                                    const slot = routines.find(
                                        (r) => r.day_of_week === day && r.period_number === p,
                                    );
                                    const subjBn = slot ? distinctBn(slot.subject_name, slot.subject_name_bn) : null;
                                    return (
                                        <td key={p} className="border border-slate-300 px-2.5 py-2 align-top">
                                            {slot ? (
                                                <div>
                                                    <div className="font-bold text-slate-900">
                                                        {slot.is_break ? slot.break_label : slot.subject_name}
                                                    </div>
                                                    {template.show_bilingual && subjBn && !slot.is_break && (
                                                        <div className="text-[10px] text-slate-600">{subjBn}</div>
                                                    )}
                                                    {slot.class_label && (
                                                        <div className="text-[10px] font-semibold text-indigo-700">
                                                            {slot.class_label}
                                                        </div>
                                                    )}
                                                    <div className="font-mono text-[10px] text-slate-500">
                                                        {slot.start_time}–{slot.end_time}
                                                    </div>
                                                    {!slot.is_break && slot.teacher_name && (
                                                        <div className="text-[10px] text-slate-700">
                                                            {slot.teacher_name}
                                                        </div>
                                                    )}
                                                    {slot.room_number && (
                                                        <div className="text-[10px] text-slate-500">
                                                            Room {slot.room_number}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-slate-300">—</span>
                                            )}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {(template.body_text_en || template.body_text_bn) && (
                <div className="relative mt-3 text-[11px] text-slate-600">
                    {template.body_text_en && <p>{template.body_text_en}</p>}
                    {template.show_bilingual && template.body_text_bn && <p>{template.body_text_bn}</p>}
                </div>
            )}

            <footer className="relative mt-7 flex flex-wrap items-end justify-between gap-3 text-center text-xs sm:flex-nowrap sm:gap-4">
                <div className="min-w-[6.5rem] flex-1 max-w-[10rem] border-t border-slate-800 pt-1 font-semibold">
                    {template.left_signature_label}
                </div>
                {template.show_seal && (
                    <OfficialSealStamp school={school} accentColor={template.accent_color} compact />
                )}
                <div className="min-w-[7rem] flex-1 max-w-[11rem]">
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
