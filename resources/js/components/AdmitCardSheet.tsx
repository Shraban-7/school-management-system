import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    StudentPhotoBox,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';

export interface AdmitTemplateConfig {
    id?: number;
    name?: string;
    style: 'classic_board' | 'modern_institutional' | 'compact_dual';
    header_title_en: string;
    header_title_bn: string;
    sub_header_en: string | null;
    sub_header_bn: string | null;
    accent_color: string;
    paper_size?: 'A4' | 'Letter';
    cards_per_page: number;
    show_photo: boolean;
    show_schedule: boolean;
    show_seat_plan: boolean;
    show_fee_clearance: boolean;
    require_fee_clearance?: boolean;
    show_watermark: boolean;
    instructions_en: string | null;
    instructions_bn: string | null;
    controller_title_en: string;
    controller_title_bn: string;
    class_teacher_label_en: string;
    class_teacher_label_bn: string;
    is_default?: boolean;
}

export interface AdmitScheduleItem {
    id: number;
    exam_date: string | null;
    start_time: string;
    end_time: string;
    subject_name: string | null;
    subject_name_bn?: string | null;
    subject_code?: string | null;
    room_number?: string | null;
    seat_range?: string | null;
}

export interface AdmitCardData {
    serial_no: string;
    student_id: number;
    student_uid: string;
    name_en: string;
    name_bn?: string | null;
    father_name_en?: string | null;
    father_name_bn?: string | null;
    mother_name_en?: string | null;
    mother_name_bn?: string | null;
    date_of_birth?: string | null;
    gender?: string | null;
    roll_number: string;
    board_roll?: string | null;
    board_registration_no?: string | null;
    photo_url?: string | null;
    class_level?: string | null;
    section_name?: string | null;
    version?: string | null;
    group_stream?: string | null;
    shift?: string | null;
    room_number?: string | null;
    class_teacher_name_en?: string | null;
    class_teacher_name_bn?: string | null;
    session_name?: string | null;
    due_balance: number;
    fee_cleared: boolean;
    schedules: AdmitScheduleItem[];
}

export type AdmitSchoolInfo = SchoolInfo;

export interface AdmitExamInfo {
    id?: number;
    name_en: string;
    name_bn?: string | null;
    exam_type?: string;
    session_name?: string | null;
    start_date?: string | null;
    end_date?: string | null;
}

interface AdmitCardSheetProps {
    school: AdmitSchoolInfo;
    exam: AdmitExamInfo;
    template: AdmitTemplateConfig;
    card: AdmitCardData;
    compact?: boolean;
    needsPageBreak?: boolean;
}

export function AdmitCardSheet({
    school,
    exam,
    template,
    card,
    compact = false,
    needsPageBreak = false,
}: AdmitCardSheetProps) {
    const isModern = template.style === 'modern_institutional';
    const isCompactStyle = compact || template.style === 'compact_dual' || template.cards_per_page === 2;

    const accreditationLine = [
        school.eiin_number ? `EIIN: ${school.eiin_number}` : '',
        school.board_affiliation ? `${school.board_affiliation} Board` : '',
        school.established_year ? `Estd. ${school.established_year}` : '',
        school.mpo_status ? 'MPO Enlisted' : '',
    ]
        .filter(Boolean)
        .join(' • ');

    const contactLine = [
        school.address,
        school.phone ? `Tel: ${school.phone}` : '',
        school.email,
        school.website,
    ]
        .filter(Boolean)
        .join(' • ');

    const studentNameBn = distinctBn(card.name_en, card.name_bn);
    const fatherNameBn = distinctBn(card.father_name_en, card.father_name_bn);
    const motherNameBn = distinctBn(card.mother_name_en, card.mother_name_bn);
    const examNameBn = distinctBn(exam.name_en, exam.name_bn);
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const headmasterNameBn = distinctBn(school.headmaster_name_en, school.headmaster_name_bn);
    const classTeacherNameBn = distinctBn(card.class_teacher_name_en, card.class_teacher_name_bn);

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`print-avoid-break relative overflow-hidden bg-white text-slate-900 ${
                isModern
                    ? 'rounded-xl border-2 shadow-sm'
                    : isCompactStyle
                      ? 'rounded-md border-2 border-dashed'
                      : 'rounded-lg border-2 sm:border-4'
            } ${isCompactStyle ? 'p-3.5 sm:p-5' : 'p-4 sm:p-7'} print:shadow-none ${needsPageBreak ? 'print-page-break' : ''}`}
        >
            {/* Classic double inner outline */}
            {!isModern && !isCompactStyle && (
                <div
                    style={{ borderColor: template.accent_color }}
                    className="pointer-events-none absolute inset-1.5 rounded border opacity-30"
                />
            )}

            {/* Background Institutional Watermark (Logo + Name) */}
            {template.show_watermark && (school.name_en || school.logo_url) && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 opacity-[0.045]">
                    <SchoolLogoGraphic
                        logoUrl={school.logo_url}
                        schoolName={school.name_en}
                        className="h-28 w-28 rounded-xl object-contain"
                    />
                    {school.name_en && (
                        <div className="-rotate-12 text-center">
                            <span className="block text-3xl font-black tracking-widest uppercase sm:text-4xl">
                                {school.name_en}
                            </span>
                            {schoolNameBn && (
                                <span className="mt-1 block text-base font-bold">{schoolNameBn}</span>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Header */}
            {isModern ? (
                <header
                    style={{ backgroundColor: template.accent_color }}
                    className={`relative mb-4 flex flex-wrap items-center justify-between gap-3 text-white ${
                        isCompactStyle
                            ? '-mx-3.5 -mt-3.5 px-3.5 py-3 sm:-mx-5 sm:-mt-5 sm:px-5 sm:py-3.5'
                            : '-mx-4 -mt-4 px-4 py-3.5 sm:-mx-7 sm:-mt-7 sm:px-7 sm:py-4'
                    }`}
                >
                    <div className="flex flex-1 items-center gap-3">
                        <div className="shrink-0 rounded-lg bg-white p-1 shadow-xs">
                            <SchoolLogoGraphic
                                logoUrl={school.logo_url}
                                schoolName={school.name_en}
                                className="h-12 w-12 rounded object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
                                {school.name_en || 'Institution Name'}
                            </h2>
                            {schoolNameBn && <p className="text-xs font-medium opacity-95">{schoolNameBn}</p>}
                            {accreditationLine && (
                                <p className="text-[11px] font-medium opacity-90">{accreditationLine}</p>
                            )}
                            {contactLine && (
                                <p className="text-[10px] opacity-80">{contactLine}</p>
                            )}
                        </div>
                    </div>
                    <div className="shrink-0 text-right">
                        <div className="rounded-md bg-white/15 px-3 py-1 text-xs font-extrabold tracking-wider uppercase backdrop-blur-xs">
                            <div>{template.header_title_en}</div>
                            <div className="text-[11px] font-semibold">{template.header_title_bn}</div>
                        </div>
                        <p className="mt-1 font-mono text-[10px] opacity-85">Serial: {card.serial_no}</p>
                    </div>
                </header>
            ) : (
                <header
                    style={{ borderBottomColor: template.accent_color }}
                    className="relative flex flex-wrap items-center justify-between gap-4 border-b-2 pb-3"
                >
                    <div className="flex flex-1 items-center gap-3">
                        <SchoolLogoGraphic
                            logoUrl={school.logo_url}
                            schoolName={school.name_en}
                            className={`shrink-0 rounded object-contain ${isCompactStyle ? 'h-12 w-12' : 'h-14 w-14'}`}
                        />
                        <div className="min-w-0">
                            <h2
                                style={{ color: template.accent_color }}
                                className="text-lg font-extrabold tracking-tight sm:text-xl"
                            >
                                {school.name_en || 'Institution Name'}
                            </h2>
                            {schoolNameBn && (
                                <p className="text-sm font-semibold text-slate-800">{schoolNameBn}</p>
                            )}
                            {accreditationLine && (
                                <p className="text-[11px] font-semibold text-slate-700">{accreditationLine}</p>
                            )}
                            {contactLine && (
                                <p className="text-[10px] text-slate-600">{contactLine}</p>
                            )}
                        </div>
                    </div>

                    <div className="shrink-0 text-right">
                        <div
                            style={{ backgroundColor: template.accent_color }}
                            className="inline-block rounded px-3 py-1 text-center text-xs font-extrabold tracking-wider text-white uppercase"
                        >
                            <div>{template.header_title_en}</div>
                            <div className="text-[11px] font-semibold">{template.header_title_bn}</div>
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-slate-500">Serial: {card.serial_no}</p>
                    </div>
                </header>
            )}

            {/* Sub-header & Exam Banner */}
            {(template.sub_header_en || template.sub_header_bn) && (
                <p className="relative mt-1.5 text-center text-[11px] font-medium text-slate-500">
                    {template.sub_header_en}
                    {template.sub_header_bn ? ` • ${template.sub_header_bn}` : ''}
                </p>
            )}

            <div className="relative mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded bg-slate-100/90 px-3 py-1.5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900">
                    <span>
                        {exam.name_en} {examNameBn ? `(${examNameBn})` : ''}
                    </span>
                    {exam.exam_type && (
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600 ring-1 ring-slate-200">
                            {exam.exam_type}
                        </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-700">
                    {exam.start_date && (
                        <span className="font-mono text-[11px] text-slate-600">
                            {exam.start_date}
                            {exam.end_date && exam.end_date !== exam.start_date ? ` – ${exam.end_date}` : ''}
                        </span>
                    )}
                    <span>Session: {card.session_name || exam.session_name || '—'}</span>
                </div>
            </div>

            {/* Student Identity & Photo */}
            <div className="relative mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
                    <div className="sm:col-span-2">
                        <span className="text-slate-500">Student Name (শিক্ষার্থীর নাম): </span>
                        <span className="font-bold text-slate-950">{card.name_en}</span>
                        {studentNameBn && <span className="ml-1 text-slate-700">({studentNameBn})</span>}
                    </div>
                    <div>
                        <span className="text-slate-500">Roll No: </span>
                        <span
                            style={{ color: template.accent_color }}
                            className="font-mono text-sm font-extrabold"
                        >
                            {card.roll_number}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500">Class / Section: </span>
                        <span className="font-semibold text-slate-900">
                            {card.class_level || '—'} {card.section_name ? `- ${card.section_name}` : ''}
                            {card.version ? ` (${card.version})` : ''}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500">Group / Shift: </span>
                        <span className="font-semibold capitalize text-slate-900">
                            {card.group_stream || 'General'} ({card.shift || 'general'})
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500">Student ID: </span>
                        <span className="font-mono font-semibold text-slate-900">{card.student_uid}</span>
                    </div>
                    <div>
                        <span className="text-slate-500">Father&apos;s Name: </span>
                        <span className="font-medium text-slate-900">
                            {card.father_name_en || '—'}
                            {fatherNameBn ? ` (${fatherNameBn})` : ''}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-500">Mother&apos;s Name: </span>
                        <span className="font-medium text-slate-900">
                            {card.mother_name_en || '—'}
                            {motherNameBn ? ` (${motherNameBn})` : ''}
                        </span>
                    </div>
                    {template.show_seat_plan && (
                        <div>
                            <span className="text-slate-500">Exam Hall: </span>
                            <span className="font-bold text-slate-900">{card.room_number || 'Hall 01'}</span>
                        </div>
                    )}
                    {(card.date_of_birth || card.gender) && !isCompactStyle && (
                        <div>
                            <span className="text-slate-500">DOB / Gender: </span>
                            <span className="font-medium text-slate-900">
                                {[card.date_of_birth, card.gender].filter(Boolean).join(' • ')}
                            </span>
                        </div>
                    )}
                    {(card.board_roll || card.board_registration_no) && (
                        <div className="sm:col-span-2">
                            <span className="text-slate-500">Board Roll / Reg: </span>
                            <span className="font-mono font-semibold text-slate-900">
                                {card.board_roll || '—'} / {card.board_registration_no || '—'}
                            </span>
                        </div>
                    )}
                </div>

                {template.show_photo && (
                    <div className="mx-auto flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-400 bg-slate-50 text-center text-[10px] text-slate-400 sm:mx-0">
                        <StudentPhotoBox photoUrl={card.photo_url} studentName={card.name_en} />
                    </div>
                )}
            </div>

            {/* Fee Clearance */}
            {template.show_fee_clearance && (
                <div className="relative mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-slate-600">
                        Accounts Clearance:
                        <strong className={`ml-1 ${card.fee_cleared ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {card.fee_cleared
                                ? 'CLEARED (পরিশোধিত)'
                                : `PENDING DUE (৳${card.due_balance.toLocaleString()})`}
                        </strong>
                    </span>
                </div>
            )}

            {/* Schedule Table */}
            {template.show_schedule && card.schedules.length > 0 && (
                <div className="relative mt-3 overflow-x-auto">
                    <table className="min-w-full border-collapse border border-slate-300 text-[11px]">
                        <thead className="bg-slate-100 text-left font-bold text-slate-700">
                            <tr>
                                <th className="border border-slate-300 px-2 py-1">Date</th>
                                <th className="border border-slate-300 px-2 py-1">Time</th>
                                <th className="border border-slate-300 px-2 py-1">Subject</th>
                                <th className="border border-slate-300 px-2 py-1">Code</th>
                                {template.show_seat_plan && (
                                    <th className="border border-slate-300 px-2 py-1">Room / Seat</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {card.schedules.map((sch) => (
                                <tr key={sch.id}>
                                    <td className="border border-slate-300 px-2 py-1 font-mono">{sch.exam_date}</td>
                                    <td className="border border-slate-300 px-2 py-1 font-mono">
                                        {sch.start_time}–{sch.end_time}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-1 font-medium">
                                        {sch.subject_name}{' '}
                                        {sch.subject_name_bn && sch.subject_name_bn !== sch.subject_name
                                            ? `(${sch.subject_name_bn})`
                                            : ''}
                                    </td>
                                    <td className="border border-slate-300 px-2 py-1 font-mono">{sch.subject_code || '—'}</td>
                                    {template.show_seat_plan && (
                                        <td className="border border-slate-300 px-2 py-1">
                                            {sch.room_number || card.room_number}{' '}
                                            {sch.seat_range ? `• ${sch.seat_range}` : ''}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Instructions */}
            {(template.instructions_bn || template.instructions_en) && !isCompactStyle && (
                <div className="relative mt-3 rounded border border-slate-200 bg-slate-50/80 p-2.5 text-[10px] leading-relaxed text-slate-700">
                    <p className="mb-1 font-bold text-slate-900">
                        Instructions for Examinees (পরীক্ষার্থীদের প্রতি নির্দেশাবলি):
                    </p>
                    {template.instructions_bn && (
                        <p className="whitespace-pre-line">{template.instructions_bn}</p>
                    )}
                    {template.instructions_en && (
                        <p className="mt-1 whitespace-pre-line text-slate-600">{template.instructions_en}</p>
                    )}
                </div>
            )}

            {/* Signatures & Official School Seal */}
            <footer
                className={`relative flex flex-wrap items-end justify-between gap-3 sm:flex-nowrap sm:gap-4 ${
                    isCompactStyle ? 'mt-5' : 'mt-7'
                } text-center text-[11px]`}
            >
                <div className="min-w-[7.5rem] flex-1 max-w-[11rem]">
                    {card.class_teacher_name_en && (
                        <div className="mb-1 text-[10px] font-medium text-slate-700">
                            {card.class_teacher_name_en}
                            {classTeacherNameBn ? ` (${classTeacherNameBn})` : ''}
                        </div>
                    )}
                    <div className="border-t border-slate-800 pt-1">
                        <div className="font-semibold text-slate-900">{template.class_teacher_label_en}</div>
                        <div className="text-[10px] text-slate-600">{template.class_teacher_label_bn}</div>
                    </div>
                </div>

                {/* Official Circular School Seal */}
                <OfficialSealStamp school={school} accentColor={template.accent_color} />

                <div className="min-w-[7.5rem] flex-1 max-w-[12rem]">
                    {school.headmaster_name_en && (
                        <div className="mb-1 text-[10px] font-medium text-slate-700">
                            {school.headmaster_name_en}
                            {headmasterNameBn ? ` (${headmasterNameBn})` : ''}
                        </div>
                    )}
                    <div className="border-t border-slate-800 pt-1">
                        <div className="font-semibold text-slate-900">{template.controller_title_en}</div>
                        <div className="text-[10px] text-slate-600">{template.controller_title_bn}</div>
                    </div>
                </div>
            </footer>
        </article>
    );
}
