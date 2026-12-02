import React from 'react';
import {
    OfficialSealStamp,
    SchoolLogoGraphic,
    StudentPhotoBox,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';

export type IdCardSchoolInfo = SchoolInfo;

export interface IdCardTemplateConfig {
    id?: number;
    name?: string;
    style: 'classic_vertical' | 'modern_lanyard' | 'landscape_smart';
    orientation: 'portrait' | 'landscape';
    header_title_en: string;
    header_title_bn: string;
    sub_header_en: string | null;
    accent_color: string;
    cards_per_row: number;
    show_photo: boolean;
    show_blood_group: boolean;
    show_father_name: boolean;
    show_guardian_phone: boolean;
    show_address: boolean;
    show_dob: boolean;
    show_watermark: boolean;
    show_qr_code: boolean;
    valid_until_label: string | null;
    authority_label_en: string;
    authority_label_bn: string;
    back_notice_en: string | null;
    is_default?: boolean;
}

export interface IdCardStudentData {
    id: number;
    student_uid: string;
    name_en: string;
    name_bn?: string | null;
    roll_number: string;
    blood_group?: string | null;
    date_of_birth?: string | null;
    gender?: string | null;
    father_name_en?: string | null;
    father_name_bn?: string | null;
    guardian_phone?: string | null;
    permanent_address?: string | null;
    class_level?: string | null;
    section_name?: string | null;
    version?: string | null;
    shift?: string | null;
    session_name?: string | null;
    photo_url?: string | null;
}

interface IdCardSheetProps {
    school: IdCardSchoolInfo;
    template: IdCardTemplateConfig;
    student: IdCardStudentData;
}

function BarcodeStrip({ value, color }: { value: string; color: string }) {
    const bars = Array.from({ length: 24 }, (_, idx) => {
        const code = value.charCodeAt(idx % Math.max(1, value.length)) + idx * 7;
        return (code % 3) + 1;
    });

    return (
        <div className="flex flex-col items-center">
            <svg viewBox="0 0 96 18" className="h-4 w-24" aria-label={`Barcode ${value}`}>
                {bars.map((w, i) => (
                    <rect
                        key={i}
                        x={i * 4}
                        y={1}
                        width={w}
                        height={16}
                        fill={color}
                        opacity={i % 4 === 0 ? 0.95 : 0.72}
                    />
                ))}
            </svg>
            <span className="font-mono text-[8px] tracking-widest text-slate-500">{value}</span>
        </div>
    );
}

export function IdCardSheet({ school, template, student }: IdCardSheetProps) {
    const isModern = template.style === 'modern_lanyard';
    const isLandscape = template.style === 'landscape_smart' || template.orientation === 'landscape';
    const studentNameBn = distinctBn(student.name_en, student.name_bn);
    const schoolNameBn = distinctBn(school.name_en, school.name_bn);

    const detailRows = [
        { label: 'ID No', value: student.student_uid, mono: true },
        {
            label: 'Class / Roll',
            value: `${student.class_level || '—'}${student.section_name ? ` (${student.section_name})` : ''} • #${student.roll_number}`,
        },
        student.version ? { label: 'Version', value: `${student.version} (${student.shift || 'day'})` } : null,
        template.show_blood_group ? { label: 'Blood Group', value: student.blood_group || '—', danger: true } : null,
        template.show_father_name ? { label: 'Father', value: student.father_name_en || '—' } : null,
        template.show_dob && student.date_of_birth ? { label: 'DOB', value: student.date_of_birth, mono: true } : null,
        template.show_guardian_phone ? { label: 'Guardian Tel', value: student.guardian_phone || '—', mono: true } : null,
        template.show_address && student.permanent_address ? { label: 'Address', value: student.permanent_address } : null,
    ].filter(Boolean) as Array<{ label: string; value: string; mono?: boolean; danger?: boolean }>;

    return (
        <article
            style={{ borderColor: template.accent_color }}
            className={`print-avoid-break relative overflow-hidden rounded-xl border-2 bg-white text-slate-900 shadow-sm print:shadow-none ${
                isLandscape ? 'w-full max-w-[440px]' : 'w-full max-w-[300px]'
            } mx-auto`}
        >
            {/* Background Watermark */}
            {template.show_watermark && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center opacity-[0.045]">
                    <SchoolLogoGraphic
                        logoUrl={school.logo_url}
                        schoolName={school.name_en}
                        className="h-24 w-24 object-contain"
                    />
                    {school.name_en && (
                        <span className="mt-1 -rotate-12 px-2 text-center text-xs font-black tracking-widest uppercase">
                            {school.name_en}
                        </span>
                    )}
                </div>
            )}

            {/* Header Band */}
            <header
                style={{ backgroundColor: template.accent_color }}
                className={`relative px-3.5 py-2.5 text-white ${isModern ? 'rounded-b-2xl' : ''}`}
            >
                <div className="flex items-center gap-2.5">
                    <div className="shrink-0 rounded-md bg-white p-0.5 shadow-xs">
                        <SchoolLogoGraphic
                            logoUrl={school.logo_url}
                            schoolName={school.name_en}
                            className="h-8 w-8 rounded object-contain"
                        />
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                        <div className="truncate text-xs font-extrabold tracking-tight">
                            {school.name_en || 'Institution Name'}
                        </div>
                        {schoolNameBn && <div className="truncate text-[10px] opacity-90">{schoolNameBn}</div>}
                        <div className="truncate text-[9px] opacity-80">
                            {school.eiin_number ? `EIIN: ${school.eiin_number}` : ''}
                            {school.board_affiliation ? ` • ${school.board_affiliation}` : ''}
                            {school.phone ? ` • ${school.phone}` : ''}
                        </div>
                    </div>
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-white/20 pt-1 text-[9px] font-bold tracking-wider uppercase">
                    <span>
                        {template.header_title_en} {template.header_title_bn ? `(${template.header_title_bn})` : ''}
                    </span>
                    {student.session_name && <span>Session {student.session_name}</span>}
                </div>
            </header>

            {template.sub_header_en && (
                <div className="relative bg-slate-100/80 px-3 py-0.5 text-center text-[9px] font-semibold tracking-wide text-slate-600 uppercase">
                    {template.sub_header_en}
                </div>
            )}

            {/* Body: Landscape vs Portrait */}
            <div className="relative p-3.5 text-xs">
                {isLandscape ? (
                    <div className="flex gap-3">
                        {template.show_photo && (
                            <div className="flex shrink-0 flex-col items-center gap-1.5">
                                <div
                                    style={{ borderColor: template.accent_color }}
                                    className="flex h-24 w-20 items-center justify-center overflow-hidden rounded-lg border-2 bg-slate-50 text-[10px] text-slate-400"
                                >
                                    <StudentPhotoBox photoUrl={student.photo_url} studentName={student.name_en} fallbackText="Photo" />
                                </div>
                                {template.show_qr_code && (
                                    <BarcodeStrip value={student.student_uid} color={template.accent_color} />
                                )}
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-extrabold text-slate-950">{student.name_en}</h3>
                            {studentNameBn && <p className="truncate text-[11px] font-medium text-slate-600">{studentNameBn}</p>}

                            <div className="mt-2 space-y-1 rounded-lg bg-slate-50/90 p-2 text-[10px]">
                                {detailRows.map((row) => (
                                    <div key={row.label} className="flex items-start justify-between gap-2">
                                        <span className="shrink-0 text-slate-500">{row.label}:</span>
                                        <strong
                                            className={`truncate text-right ${row.mono ? 'font-mono' : ''} ${
                                                row.danger ? 'text-rose-700' : 'text-slate-900'
                                            }`}
                                        >
                                            {row.value}
                                        </strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center">
                        {template.show_photo && (
                            <div
                                style={{ borderColor: template.accent_color }}
                                className={`mx-auto flex h-24 w-20 items-center justify-center overflow-hidden border-2 bg-slate-50 text-[10px] text-slate-400 ${
                                    isModern ? 'rounded-full' : 'rounded-lg'
                                }`}
                            >
                                <StudentPhotoBox photoUrl={student.photo_url} studentName={student.name_en} fallbackText="Photo" />
                            </div>
                        )}
                        <h3 className="mt-2 text-sm font-extrabold text-slate-950">{student.name_en}</h3>
                        {studentNameBn && <p className="text-[11px] font-medium text-slate-600">{studentNameBn}</p>}

                        <div className="mt-2 space-y-1 rounded-lg bg-slate-50/90 p-2 text-left text-[10px]">
                            {detailRows.map((row) => (
                                <div key={row.label} className="flex items-start justify-between gap-2">
                                    <span className="shrink-0 text-slate-500">{row.label}:</span>
                                    <strong
                                        className={`truncate text-right ${row.mono ? 'font-mono' : ''} ${
                                            row.danger ? 'text-rose-700' : 'text-slate-900'
                                        }`}
                                    >
                                        {row.value}
                                    </strong>
                                </div>
                            ))}
                        </div>

                        {template.show_qr_code && (
                            <div className="mt-2 flex justify-center">
                                <BarcodeStrip value={student.student_uid} color={template.accent_color} />
                            </div>
                        )}
                    </div>
                )}

                {/* Signatures & Validity */}
                <footer className="mt-3 flex flex-wrap items-end justify-between gap-x-2 gap-y-1 border-t border-slate-200 pt-2 text-[9px] text-slate-500">
                    <div className="min-w-0">
                        <div className="font-semibold text-slate-700">
                            {template.valid_until_label || (student.session_name ? `Session: ${student.session_name}` : 'Active Student')}
                        </div>
                        {school.address && <div className="max-w-[130px] truncate">{school.address}</div>}
                    </div>
                    <OfficialSealStamp school={school} accentColor={template.accent_color} compact />
                    <div className="min-w-0 text-right">
                        {school.headmaster_name_en && (
                            <div className="mb-0.5 text-[8px] font-medium text-slate-700">{school.headmaster_name_en}</div>
                        )}
                        <div className="border-t border-slate-700 px-1.5 pt-0.5 font-semibold text-slate-800">
                            {template.authority_label_en}
                        </div>
                        {template.authority_label_bn && (
                            <div className="text-[8px] text-slate-500">{template.authority_label_bn}</div>
                        )}
                    </div>
                </footer>

                {template.back_notice_en && (
                    <p className="mt-2 border-t border-dashed border-slate-200 pt-1 text-center text-[8px] leading-tight text-slate-500">
                        {template.back_notice_en}
                    </p>
                )}
            </div>
        </article>
    );
}
