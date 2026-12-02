import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    StudentPhotoBox,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';
import type { DocumentTemplateConfig } from '@/components/DocumentTemplateTypes';

export interface CertificateStudentData {
    id?: number;
    student_uid: string;
    name_en: string;
    name_bn?: string | null;
    father_name_en?: string | null;
    mother_name_en?: string | null;
    date_of_birth?: string | null;
    roll_number: string;
    board_roll?: string | null;
    board_registration_no?: string | null;
    class_level?: string | null;
    section_name?: string | null;
    session_name?: string | null;
    permanent_address?: string | null;
    photo_url?: string | null;
}

interface CertificateSheetProps {
    school: SchoolInfo;
    template: DocumentTemplateConfig;
    type: 'tc' | 'testimonial' | 'studentship';
    serialNo: string;
    issueDate: string;
    remarks?: string | null;
    student: CertificateStudentData;
}

const SUBTYPE_TITLES: Record<'tc' | 'testimonial' | 'studentship', { en: string; bn: string }> = {
    tc: { en: 'TRANSFER CERTIFICATE (TC)', bn: 'বিদ্যালয় পরিত্যাগের ছাড়পত্র' },
    studentship: { en: 'STUDENTSHIP CERTIFICATE', bn: 'অধ্যয়নরত প্রত্যয়নপত্র' },
    testimonial: { en: 'TESTIMONIAL / CHARACTER CERTIFICATE', bn: 'প্রশংসাপত্র / চারিত্রিক সনদ' },
};

export function CertificateSheet({
    school,
    template,
    type,
    serialNo,
    issueDate,
    remarks,
    student,
}: CertificateSheetProps) {
    const isModern = template.style === 'modern';
    const isCompact = template.style === 'compact';
    const titleMeta = SUBTYPE_TITLES[type];
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);
    const studentNameBn = distinctBn(student.name_en, student.name_bn);
    const headmasterNameBn = distinctBn(school.headmaster_name_en, school.headmaster_name_bn);

    const accreditation = [
        school.address,
        school.eiin_number ? `EIIN: ${school.eiin_number}` : '',
        school.board_affiliation ? `${school.board_affiliation} Board` : '',
        school.established_year ? `Estd. ${school.established_year}` : '',
    ]
        .filter(Boolean)
        .join(' • ');

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`print-avoid-break relative overflow-hidden bg-white text-slate-900 ${
                isModern
                    ? 'rounded-xl border-2 shadow-sm'
                    : isCompact
                      ? 'rounded-lg border-2 p-4 sm:p-7'
                      : 'rounded-xl border-4 border-double p-5 sm:border-8 sm:p-10'
            } ${isModern ? (isCompact ? 'p-4 sm:p-6' : 'p-4 sm:p-9') : ''} print:shadow-none`}
        >
            {/* Watermark */}
            {template.show_watermark && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.045]">
                    {template.show_logo && (
                        <SchoolLogoGraphic
                            logoUrl={school.logo_url}
                            schoolName={school.name_en}
                            className="h-32 w-32 object-contain"
                        />
                    )}
                    {school.name_en && (
                        <span className="mt-2 -rotate-12 text-center text-3xl font-black tracking-widest uppercase">
                            {school.name_en}
                        </span>
                    )}
                </div>
            )}

            {/* Header */}
            {isModern ? (
                <header
                    style={{ backgroundColor: template.accent_color }}
                    className={`relative mb-6 text-center text-white ${
                        isCompact
                            ? '-mx-4 -mt-4 px-4 py-4 sm:-mx-6 sm:-mt-6 sm:px-6 sm:py-5'
                            : '-mx-4 -mt-4 px-4 py-4 sm:-mx-9 sm:-mt-9 sm:px-9 sm:py-5'
                    }`}
                >
                    <div className="flex flex-col items-center justify-center gap-2">
                        {template.show_logo && (
                            <div className="rounded-xl bg-white p-1.5 shadow-sm">
                                <SchoolLogoGraphic
                                    logoUrl={school.logo_url}
                                    schoolName={school.name_en}
                                    className="h-14 w-14 object-contain"
                                />
                            </div>
                        )}
                        <h1 className="text-2xl font-extrabold">{school.name_en || 'Institution Name'}</h1>
                        {template.show_bilingual && schoolNameBn && (
                            <p className="text-sm font-semibold opacity-90">{schoolNameBn}</p>
                        )}
                        {accreditation && <p className="text-xs opacity-85">{accreditation}</p>}
                    </div>
                </header>
            ) : (
                <header
                    style={{ borderBottomColor: template.accent_color }}
                    className="relative border-b-2 pb-4 text-center"
                >
                    {template.show_logo && (
                        <div className="mb-2 flex justify-center">
                            <SchoolLogoGraphic
                                logoUrl={school.logo_url}
                                schoolName={school.name_en}
                                className="h-16 w-16 rounded object-contain"
                            />
                        </div>
                    )}
                    <h1 style={{ color: template.accent_color }} className="text-2xl font-extrabold">
                        {school.name_en || 'Institution Name'}
                    </h1>
                    {template.show_bilingual && schoolNameBn && (
                        <p className="text-base font-bold text-slate-700">{schoolNameBn}</p>
                    )}
                    {accreditation && <p className="mt-1 text-xs text-slate-600">{accreditation}</p>}
                </header>
            )}

            <div className="relative mt-4 text-center">
                <div
                    style={{ borderColor: template.accent_color, color: template.accent_color }}
                    className="inline-block rounded border-2 px-6 py-1.5 text-center"
                >
                    <div className="text-base font-extrabold tracking-wide uppercase">
                        {titleMeta.en}
                    </div>
                    {template.show_bilingual && (
                        <div className="text-xs font-semibold text-slate-700">{titleMeta.bn}</div>
                    )}
                </div>
                {template.sub_header_en && (
                    <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                        {template.sub_header_en}
                        {template.show_bilingual && template.sub_header_bn ? ` • ${template.sub_header_bn}` : ''}
                    </p>
                )}
            </div>

            <div className="relative mt-5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
                <span>
                    Ref / Serial No: <span className="font-mono text-slate-900">{serialNo}</span>
                </span>
                <span>
                    Issue Date: <span className="font-mono text-slate-900">{issueDate}</span>
                </span>
            </div>

            <div className="relative mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:gap-6">
                <div className={`min-w-0 flex-1 space-y-4 ${isCompact ? 'text-xs leading-6' : 'text-sm leading-7 sm:leading-8'} text-slate-800`}>
                    {type === 'studentship' ? (
                        <p>
                            This is to certify that <strong>{student.name_en}</strong>
                            {template.show_bilingual && studentNameBn ? ` (${studentNameBn})` : ''}
                            {template.show_parents ? (
                                <>
                                    , son/daughter of <strong>{student.father_name_en || '—'}</strong> and{' '}
                                    <strong>{student.mother_name_en || '—'}</strong>
                                </>
                            ) : null}
                            , bearing Student ID <strong className="font-mono">{student.student_uid}</strong>, Roll{' '}
                            <strong>{student.roll_number}</strong>, is a regular bona fide student of Class{' '}
                            <strong>
                                {student.class_level || '—'}
                                {student.section_name ? ` (${student.section_name})` : ''}
                            </strong>{' '}
                            of this institution during academic session{' '}
                            <strong>{student.session_name || 'Current'}</strong>.
                        </p>
                    ) : type === 'tc' ? (
                        <p>
                            This is to certify that <strong>{student.name_en}</strong>
                            {template.show_bilingual && studentNameBn ? ` (${studentNameBn})` : ''}
                            {template.show_parents ? (
                                <>
                                    , son/daughter of <strong>{student.father_name_en || '—'}</strong> and{' '}
                                    <strong>{student.mother_name_en || '—'}</strong>
                                </>
                            ) : null}
                            , resident of <strong>{student.permanent_address || 'Bangladesh'}</strong>, bearing
                            Student ID <strong className="font-mono">{student.student_uid}</strong> and Roll{' '}
                            <strong>{student.roll_number}</strong> in Class{' '}
                            <strong>
                                {student.class_level || '—'}
                                {student.section_name ? ` (${student.section_name})` : ''}
                            </strong>
                            , has cleared all school dues up to date and is hereby granted this Transfer Certificate (TC)
                            on guardian&apos;s application.
                        </p>
                    ) : (
                        <p>
                            This is to certify that <strong>{student.name_en}</strong>
                            {template.show_bilingual && studentNameBn ? ` (${studentNameBn})` : ''}
                            {template.show_parents ? (
                                <>
                                    , son/daughter of <strong>{student.father_name_en || '—'}</strong> and{' '}
                                    <strong>{student.mother_name_en || '—'}</strong>
                                </>
                            ) : null}
                            , Student ID <strong className="font-mono">{student.student_uid}</strong>, Class{' '}
                            <strong>
                                {student.class_level || '—'}
                                {student.section_name ? ` (${student.section_name})` : ''}
                            </strong>
                            , Roll <strong>{student.roll_number}</strong>
                            {student.board_roll ? `, Board Roll ${student.board_roll}` : ''}
                            {student.board_registration_no ? `, Reg. No. ${student.board_registration_no}` : ''}, bore a
                            good moral character during their study in this institution. To the best of my knowledge, they
                            did not take part in any activity subversive of the state or discipline.
                        </p>
                    )}

                    <p>
                        {student.date_of_birth && (
                            <>
                                Date of Birth as recorded in the admission register:{' '}
                                <strong className="font-mono">{student.date_of_birth}</strong>.{' '}
                            </>
                        )}
                        {remarks ||
                            template.body_text_en ||
                            'We wish them every success in future academic and personal endeavors.'}
                    </p>
                    {template.show_bilingual && template.body_text_bn && (
                        <p className="text-xs text-slate-600">{template.body_text_bn}</p>
                    )}
                </div>

                {template.show_photo && (
                    <div className="mx-auto flex h-28 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-slate-300 bg-slate-50 text-xs text-slate-400 sm:mx-0">
                        <StudentPhotoBox photoUrl={student.photo_url} studentName={student.name_en} />
                    </div>
                )}
            </div>

            <footer
                className={`relative flex flex-wrap items-end justify-between gap-3 text-center text-xs sm:flex-nowrap sm:gap-4 ${
                    isCompact ? 'mt-8 sm:mt-10' : 'mt-10 sm:mt-16'
                }`}
            >
                <div className="min-w-[7rem] flex-1 max-w-[11rem] border-t border-slate-800 pt-1.5">
                    <div className="font-bold">{template.left_signature_label}</div>
                    <div className="text-[11px] text-slate-500">Office Assistant</div>
                </div>

                {template.show_seal && (
                    <OfficialSealStamp school={school} accentColor={template.accent_color} />
                )}

                <div className="min-w-[8rem] flex-1 max-w-[13rem]">
                    {school.headmaster_name_en && (
                        <div className="mb-1 text-[11px] font-medium text-slate-700">
                            {school.headmaster_name_en}
                            {template.show_bilingual && headmasterNameBn ? ` (${headmasterNameBn})` : ''}
                        </div>
                    )}
                    <div className="border-t border-slate-800 pt-1.5">
                        <div className="font-bold">{template.right_signature_label}</div>
                        <div className="text-[11px] text-slate-600">{school.name_en}</div>
                    </div>
                </div>
            </footer>
        </article>
    );
}
