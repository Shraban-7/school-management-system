import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';
import type { DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';

export interface TranscriptSubjectRow {
    subject_id: number;
    subject_en: string | null;
    subject_bn?: string | null;
    full_marks: number;
    pass_marks: number;
    written_marks: number | null;
    mcq_marks: number | null;
    practical_marks: number | null;
    total: number | null;
    grade: string;
    point: number;
    passed: boolean;
    is_absent: boolean;
}

export interface TranscriptReport {
    institution: SchoolInfo;
    exam: {
        id: number;
        name_en: string;
        name_bn: string | null;
        exam_type: string;
        session_name: string | null;
    };
    student: {
        id: number;
        name_en: string;
        name_bn: string | null;
        roll_number: string | null;
        class_label: string | null;
        father_name: string | null;
        mother_name: string | null;
    };
    subjects: TranscriptSubjectRow[];
    summary: {
        gpa: number | null;
        grade: string;
        passed: boolean | null;
        total: number;
        full_total: number;
        subject_count: number;
        failed_count: number;
        has_marks: boolean;
    };
}

interface TranscriptSheetProps {
    report: TranscriptReport;
    template: DocumentTemplateConfig;
}

function fmtNum(value: number | null): string {
    if (value === null || value === undefined) return '—';
    return String(Math.round(value * 10) / 10);
}

export function TranscriptSheet({ report, template }: TranscriptSheetProps) {
    const isModern = template.style === 'modern';
    const isCompact = template.style === 'compact';
    const inst = report.institution;
    const schoolNameBn = distinctBn(inst.name_en, inst.name_bn);
    const examNameBn = distinctBn(report.exam.name_en, report.exam.name_bn);
    const studentNameBn = distinctBn(report.student.name_en, report.student.name_bn);

    const accreditation = [
        inst.address,
        inst.eiin_number ? `EIIN: ${inst.eiin_number}` : '',
        inst.board_affiliation ? `${inst.board_affiliation} Board` : '',
    ]
        .filter(Boolean)
        .join(' • ');

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`print-avoid-break relative overflow-hidden bg-white text-slate-900 ${
                isModern ? 'rounded-xl border-2 p-4 shadow-sm sm:p-6' : isCompact ? 'rounded-lg border p-3.5 sm:p-5' : 'rounded-xl border-2 p-4 sm:p-7'
            } print:shadow-none`}
        >
            {template.show_watermark && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.04]">
                    {template.show_logo && (
                        <SchoolLogoGraphic
                            logoUrl={inst.logo_url}
                            schoolName={inst.name_en ?? undefined}
                            className="h-28 w-28 object-contain"
                        />
                    )}
                    {inst.name_en && (
                        <span className="-rotate-12 text-center text-3xl font-black tracking-widest uppercase">
                            {inst.name_en}
                        </span>
                    )}
                </div>
            )}

            {isModern ? (
                <header
                    style={{ backgroundColor: template.accent_color }}
                    className="relative -mx-4 -mt-4 mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-white sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-4"
                >
                    <div className="flex items-center gap-3">
                        {template.show_logo && (
                            <div className="rounded-lg bg-white p-1">
                                <SchoolLogoGraphic
                                    logoUrl={inst.logo_url}
                                    schoolName={inst.name_en ?? undefined}
                                    className="h-12 w-12 object-contain"
                                />
                            </div>
                        )}
                        <div>
                            <h2 className="text-lg font-extrabold">{inst.name_en}</h2>
                            {template.show_bilingual && schoolNameBn && (
                                <p className="text-xs opacity-90">{schoolNameBn}</p>
                            )}
                            {accreditation && <p className="text-[11px] opacity-80">{accreditation}</p>}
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
                    <div className="flex flex-col items-center justify-center gap-1">
                        {template.show_logo && (
                            <SchoolLogoGraphic
                                logoUrl={inst.logo_url}
                                schoolName={inst.name_en ?? undefined}
                                className="h-14 w-14 rounded object-contain"
                            />
                        )}
                        <h2 style={{ color: template.accent_color }} className="text-xl font-extrabold">
                            {inst.name_en}
                        </h2>
                        {template.show_bilingual && schoolNameBn && (
                            <p className="text-sm font-semibold text-slate-700">{schoolNameBn}</p>
                        )}
                        {accreditation && <p className="text-xs text-slate-500">{accreditation}</p>}
                        <p
                            style={{ backgroundColor: template.accent_color }}
                            className="mt-2 inline-block rounded px-4 py-1 text-xs font-bold tracking-wider text-white uppercase"
                        >
                            {template.header_title_en}
                            {template.show_bilingual && template.header_title_bn ? ` (${template.header_title_bn})` : ''}
                        </p>
                    </div>
                </header>
            )}

            <div className="relative mt-3 rounded bg-slate-100 px-3 py-1.5 text-center text-xs font-bold text-slate-800">
                {report.exam.name_en}
                {template.show_bilingual && examNameBn ? ` (${examNameBn})` : ''} • Session:{' '}
                {report.exam.session_name || '—'}
            </div>

            <dl className="relative mt-4 grid grid-cols-1 gap-x-6 gap-y-2 rounded-lg border border-slate-200 p-3.5 text-xs sm:grid-cols-3">
                <div>
                    <dt className="text-slate-500">Student Name</dt>
                    <dd className="font-bold text-slate-950">
                        {report.student.name_en}
                        {template.show_bilingual && studentNameBn ? ` (${studentNameBn})` : ''}
                    </dd>
                </div>
                <div>
                    <dt className="text-slate-500">Roll No</dt>
                    <dd className="font-mono font-bold text-slate-900">{report.student.roll_number ?? '—'}</dd>
                </div>
                <div>
                    <dt className="text-slate-500">Class</dt>
                    <dd className="font-semibold text-slate-900">{report.student.class_label ?? '—'}</dd>
                </div>
                {template.show_parents && (
                    <>
                        <div>
                            <dt className="text-slate-500">Father&apos;s Name</dt>
                            <dd className="font-medium text-slate-900">{report.student.father_name ?? '—'}</dd>
                        </div>
                        <div>
                            <dt className="text-slate-500">Mother&apos;s Name</dt>
                            <dd className="font-medium text-slate-900">{report.student.mother_name ?? '—'}</dd>
                        </div>
                    </>
                )}
                <div>
                    <dt className="text-slate-500">Exam Type</dt>
                    <dd className="font-medium capitalize text-slate-900">{report.exam.exam_type}</dd>
                </div>
            </dl>

            {!report.summary.has_marks ? (
                <div className="relative mt-4 rounded-lg border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
                    No marks have been recorded for this examination yet.
                </div>
            ) : (
                <>
                    <div className="relative mt-4 overflow-x-auto">
                        <table className="min-w-full border-collapse border border-slate-300 text-xs">
                            <thead className="bg-slate-100 text-left font-bold text-slate-700">
                                <tr>
                                    <th className="border border-slate-300 px-3 py-1.5">Subject</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">Written</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">MCQ</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">Practical</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">Total</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">Full</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">Grade</th>
                                    <th className="border border-slate-300 px-2 py-1.5 text-center">GP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.subjects.map((s) => {
                                    const subjBn = distinctBn(s.subject_en, s.subject_bn);
                                    return (
                                        <tr key={s.subject_id}>
                                            <td className="border border-slate-300 px-3 py-1.5 font-medium">
                                                {s.subject_en}
                                                {template.show_bilingual && subjBn ? ` (${subjBn})` : ''}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                                                {s.is_absent ? '—' : fmtNum(s.written_marks)}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                                                {s.is_absent ? '—' : fmtNum(s.mcq_marks)}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                                                {s.is_absent ? '—' : fmtNum(s.practical_marks)}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono font-bold">
                                                {s.is_absent ? 'Abs' : fmtNum(s.total)}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                                                {fmtNum(s.full_marks)}
                                            </td>
                                            <td
                                                className={`border border-slate-300 px-2 py-1.5 text-center font-bold ${
                                                    s.passed ? 'text-emerald-700' : 'text-rose-700'
                                                }`}
                                            >
                                                {s.grade}
                                            </td>
                                            <td className="border border-slate-300 px-2 py-1.5 text-center font-mono">
                                                {s.point.toFixed(2)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="relative mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3.5 text-xs sm:grid-cols-4">
                        <div>
                            <div className="text-slate-500">Total Marks</div>
                            <div className="text-base font-extrabold text-slate-900">
                                {fmtNum(report.summary.total)} / {fmtNum(report.summary.full_total)}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-500">GPA</div>
                            <div className="text-base font-extrabold text-slate-900">
                                {report.summary.gpa === null ? '—' : report.summary.gpa.toFixed(2)}
                            </div>
                        </div>
                        <div>
                            <div className="text-slate-500">Letter Grade</div>
                            <div className="text-base font-extrabold text-slate-900">{report.summary.grade}</div>
                        </div>
                        <div>
                            <div className="text-slate-500">Result Status</div>
                            <div
                                className={`text-base font-extrabold ${
                                    report.summary.passed ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                            >
                                {report.summary.passed ? 'PASSED' : 'FAILED'}
                            </div>
                        </div>
                    </div>
                </>
            )}

            {template.body_text_en && (
                <p className="relative mt-3 text-[11px] text-slate-600">{template.body_text_en}</p>
            )}

            <footer className={`relative flex flex-wrap items-end justify-between gap-3 text-center text-xs sm:flex-nowrap sm:gap-4 ${isCompact ? 'mt-7' : 'mt-10 sm:mt-12'}`}>
                <div className="min-w-[6.5rem] flex-1 max-w-[10rem] border-t border-slate-800 pt-1">
                    <div className="font-semibold">{template.left_signature_label}</div>
                </div>
                {template.show_seal ? (
                    <OfficialSealStamp school={inst} accentColor={template.accent_color} compact />
                ) : (
                    <div className="min-w-[6.5rem] flex-1 max-w-[10rem] border-t border-slate-800 pt-1">
                        <div className="font-semibold">{template.middle_signature_label || 'Class Teacher'}</div>
                    </div>
                )}
                <div className="min-w-[7rem] flex-1 max-w-[11rem]">
                    {inst.headmaster_name_en && (
                        <div className="mb-0.5 text-[10px] font-medium text-slate-700">{inst.headmaster_name_en}</div>
                    )}
                    <div className="border-t border-slate-800 pt-1">
                        <div className="font-semibold">{template.right_signature_label}</div>
                    </div>
                </div>
            </footer>
        </article>
    );
}
