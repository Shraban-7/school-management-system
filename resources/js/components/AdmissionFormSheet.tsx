import React from 'react';
import {
    SchoolLogoGraphic,
    StudentPhotoBox,
    distinctBn,
    type SchoolInfo,
} from '@/components/DocumentBranding';

export interface AdmissionApplicationData {
    id: number;
    application_no: string;
    session_id?: number | null;
    session_name?: string | null;
    class_id?: number | null;
    class_label?: string | null;
    applicant_name_en: string;
    applicant_name_bn?: string | null;
    photo_url?: string | null;
    date_of_birth?: string | null;
    gender: string;
    blood_group?: string | null;
    religion?: string | null;
    nationality?: string | null;
    birth_certificate_number?: string | null;
    applying_for_class: string;
    version?: string | null;
    shift?: string | null;
    group?: string | null;
    father_name_en?: string | null;
    father_name_bn?: string | null;
    father_nid?: string | null;
    father_phone?: string | null;
    father_occupation?: string | null;
    mother_name_en?: string | null;
    mother_name_bn?: string | null;
    mother_nid?: string | null;
    mother_phone?: string | null;
    mother_occupation?: string | null;
    guardian_name?: string | null;
    guardian_relation?: string | null;
    guardian_phone?: string | null;
    guardian_address?: string | null;
    present_address?: string | null;
    permanent_address?: string | null;
    previous_school?: string | null;
    previous_class?: string | null;
    previous_gpa?: number | null;
    tc_number?: string | null;
    submitted_documents?: string[];
    admission_fee_amount: number;
    fee_paid: boolean;
    payment_reference?: string | null;
    admission_test_date?: string | null;
    admission_test_score?: number | null;
    status: string;
    remarks?: string | null;
    enrolled_student_id?: number | null;
    reviewer_name?: string | null;
    reviewed_at?: string | null;
    created_at?: string | null;
}

export interface AdmissionSchoolInfo extends SchoolInfo {
    admission_info?: string | null;
    admission_guidelines?: string | null;
}

interface AdmissionFormSheetProps {
    mode: 'filled' | 'blank';
    application?: AdmissionApplicationData | null;
    school: AdmissionSchoolInfo;
    documentChecklist: Record<string, string>;
}

export function AdmissionFormSheet({
    mode,
    application,
    school,
    documentChecklist,
}: AdmissionFormSheetProps) {
    const isFilled = mode === 'filled' && !!application;
    const submitted = new Set(isFilled ? (application?.submitted_documents ?? []) : []);
    const schoolBn = distinctBn(school.name_en, school.name_bn);
    const blankLine = <span className="inline-block w-full border-b border-dotted border-slate-400">&nbsp;</span>;

    const val = (v?: string | number | null) =>
        isFilled ? (v !== null && v !== undefined && String(v).trim() !== '' ? String(v) : '—') : blankLine;

    return (
        <div className="mx-auto w-full max-w-[794px] rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-4 print:shadow-none">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b-2 border-indigo-900 pb-3">
                <div className="shrink-0">
                    <SchoolLogoGraphic
                        logoUrl={school.logo_url}
                        schoolName={school.name_en}
                        className="h-14 w-14 rounded-lg object-contain"
                    />
                </div>
                <div className="min-w-0 flex-1 text-center">
                    <h1 className="text-lg font-extrabold tracking-wide text-indigo-950 uppercase sm:text-xl">
                        {school.name_en || 'School Management System'}
                    </h1>
                    {schoolBn && (
                        <p className="text-xs font-semibold text-slate-700">{schoolBn}</p>
                    )}
                    <p className="mt-0.5 text-[11px] text-slate-600">
                        {[
                            school.eiin_number ? `EIIN: ${school.eiin_number}` : null,
                            school.board_affiliation ? `Board: ${school.board_affiliation}` : null,
                            school.established_year ? `Est. ${school.established_year}` : null,
                        ]
                            .filter(Boolean)
                            .join(' • ')}
                    </p>
                    {school.address && (
                        <p className="text-[11px] text-slate-600">{school.address}</p>
                    )}
                    <p className="text-[10px] text-slate-500">
                        {[school.phone ? `Phone: ${school.phone}` : null, school.email ? `Email: ${school.email}` : null]
                            .filter(Boolean)
                            .join(' | ')}
                    </p>
                </div>
                <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded border border-dashed border-slate-400 bg-slate-50 text-[10px] text-slate-400">
                    {isFilled ? (
                        <StudentPhotoBox
                            photoUrl={application?.photo_url}
                            studentName={application?.applicant_name_en || 'Applicant'}
                            fallbackText="Passport Photo"
                        />
                    ) : (
                        <span className="px-1 text-center">Passport Photo</span>
                    )}
                </div>
            </div>

            {/* Banner */}
            <div className="mt-3 rounded bg-indigo-900 py-1.5 text-center text-xs font-bold tracking-widest text-white uppercase">
                Student Admission Application Form
            </div>

            {/* Meta Bar */}
            <div className="mt-2.5 grid grid-cols-2 gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] sm:grid-cols-4">
                <div>
                    <span className="font-semibold text-slate-500">App No:</span>{' '}
                    <span className="font-mono font-bold text-slate-900">
                        {isFilled ? application?.application_no : 'ADM-____-____'}
                    </span>
                </div>
                <div>
                    <span className="font-semibold text-slate-500">Session:</span>{' '}
                    <span className="font-semibold text-slate-900">
                        {isFilled ? (application?.session_name || new Date().getFullYear()) : new Date().getFullYear()}
                    </span>
                </div>
                <div>
                    <span className="font-semibold text-slate-500">Date:</span>{' '}
                    <span className="font-semibold text-slate-900">
                        {isFilled ? (application?.created_at || '—') : '___/___/_____'}
                    </span>
                </div>
                <div>
                    <span className="font-semibold text-slate-500">Status:</span>{' '}
                    <span className="font-bold uppercase text-indigo-800">
                        {isFilled ? application?.status.replace('_', ' ') : 'NEW'}
                    </span>
                </div>
            </div>

            {/* Section 1 */}
            <SectionHeading title="1. Applicant & Academic Preference" />
            <div className="grid grid-cols-1 border border-slate-300 text-xs sm:grid-cols-2">
                <FieldCell label="Applicant Name (EN)" value={val(application?.applicant_name_en)} />
                <FieldCell label="Applicant Name (BN)" value={val(application?.applicant_name_bn)} />
                <FieldCell label="Applying For Class" value={val(application?.applying_for_class)} />
                <FieldCell
                    label="Version / Shift"
                    value={
                        isFilled
                            ? `${application?.version || 'Bangla'} / ${application?.shift || 'Morning'}`
                            : blankLine
                    }
                />
                <FieldCell label="Group (Class 9-12)" value={val(application?.group || (isFilled ? 'General' : null))} />
                <FieldCell label="Date of Birth" value={val(application?.date_of_birth)} />
                <FieldCell
                    label="Gender / Blood Group"
                    value={
                        isFilled
                            ? [application?.gender, application?.blood_group].filter(Boolean).join(' / ')
                            : blankLine
                    }
                />
                <FieldCell
                    label="Religion / Nationality"
                    value={
                        isFilled
                            ? [application?.religion || '—', application?.nationality || 'Bangladeshi'].join(' / ')
                            : blankLine
                    }
                />
                <FieldCell
                    label="Birth Reg. No (17-digit)"
                    value={val(application?.birth_certificate_number)}
                    fullWidth
                />
            </div>

            {/* Section 2 */}
            <SectionHeading title="2. Parents & Guardian Information" />
            <div className="grid grid-cols-1 border border-slate-300 text-xs sm:grid-cols-2">
                <FieldCell label="Father's Name" value={val(application?.father_name_en)} />
                <FieldCell
                    label="Father's Phone / NID"
                    value={
                        isFilled
                            ? [application?.father_phone, application?.father_nid].filter(Boolean).join(' | ') || '—'
                            : blankLine
                    }
                />
                <FieldCell label="Mother's Name" value={val(application?.mother_name_en)} />
                <FieldCell
                    label="Mother's Phone / NID"
                    value={
                        isFilled
                            ? [application?.mother_phone, application?.mother_nid].filter(Boolean).join(' | ') || '—'
                            : blankLine
                    }
                />
                <FieldCell
                    label="Guardian & Relation"
                    value={
                        isFilled
                            ? [
                                  application?.guardian_name,
                                  application?.guardian_relation ? `(${application.guardian_relation})` : null,
                              ]
                                  .filter(Boolean)
                                  .join(' ') || '—'
                            : blankLine
                    }
                />
                <FieldCell label="Guardian Phone" value={val(application?.guardian_phone)} />
                <FieldCell label="Present Address" value={val(application?.present_address)} />
                <FieldCell label="Permanent Address" value={val(application?.permanent_address)} />
            </div>

            {/* Section 3 */}
            <SectionHeading title="3. Previous Academic Record" />
            <div className="grid grid-cols-1 border border-slate-300 text-xs sm:grid-cols-2">
                <FieldCell label="Previous School" value={val(application?.previous_school)} />
                <FieldCell label="Previous Class" value={val(application?.previous_class)} />
                <FieldCell
                    label="Previous GPA"
                    value={
                        isFilled
                            ? application?.previous_gpa !== null && application?.previous_gpa !== undefined
                                ? Number(application.previous_gpa).toFixed(2)
                                : '—'
                            : blankLine
                    }
                />
                <FieldCell label="Transfer Cert. (TC) No" value={val(application?.tc_number)} />
            </div>

            {/* Section 4 */}
            <SectionHeading title="4. Required Documents Checklist" />
            <div className="grid grid-cols-1 gap-1.5 rounded border border-slate-300 p-2.5 text-[11px] sm:grid-cols-2">
                {Object.entries(documentChecklist).map(([key, label]) => {
                    const checked = submitted.has(key);
                    return (
                        <div key={key} className="flex items-center gap-2">
                            <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                                    checked
                                        ? 'border-indigo-700 bg-indigo-700 text-white'
                                        : 'border-slate-400 bg-white text-transparent'
                                }`}
                            >
                                ✓
                            </span>
                            <span className="text-slate-700">{label}</span>
                        </div>
                    );
                })}
            </div>

            {/* Section 5 */}
            <SectionHeading title="5. For Office Use Only" />
            <div className="grid grid-cols-1 border border-slate-300 text-xs sm:grid-cols-2">
                <FieldCell
                    label="Admission Fee"
                    value={
                        isFilled
                            ? `BDT ${Number(application?.admission_fee_amount ?? 0).toFixed(2)} (${application?.fee_paid ? 'PAID' : 'UNPAID'})`
                            : 'BDT ____________ (Paid / Unpaid)'
                    }
                />
                <FieldCell label="Payment Ref / Receipt" value={val(application?.payment_reference)} />
                <FieldCell label="Admission Test Date" value={val(application?.admission_test_date)} />
                <FieldCell
                    label="Test Score / Remarks"
                    value={
                        isFilled
                            ? [
                                  application?.admission_test_score !== null && application?.admission_test_score !== undefined
                                      ? `Score: ${application.admission_test_score}`
                                      : null,
                                  application?.remarks || null,
                              ]
                                  .filter(Boolean)
                                  .join(' — ') || '—'
                            : blankLine
                    }
                />
            </div>

            {/* Declaration */}
            <div className="mt-3 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <strong className="text-slate-800">Declaration:</strong> I hereby declare that all information provided in this admission application is true and accurate. I agree to abide by all academic, attendance, and disciplinary rules of {school.name_en || 'the institution'}.
            </div>

            {/* Signatures */}
            <div className="mt-10 grid grid-cols-3 gap-4 text-center text-[11px] text-slate-700">
                <div>
                    <div className="mx-auto mb-1 w-4/5 border-t border-slate-500" />
                    Applicant / Guardian Signature
                </div>
                <div>
                    <div className="mx-auto mb-1 w-4/5 border-t border-slate-500" />
                    Admission Office Verification
                </div>
                <div>
                    <div className="mx-auto mb-1 w-4/5 border-t border-slate-500" />
                    {school.headmaster_name_en || 'Headmaster / Principal'}
                </div>
            </div>
        </div>
    );
}

function SectionHeading({ title }: { title: string }) {
    return (
        <div className="mt-3 mb-1.5 border-l-4 border-indigo-600 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold tracking-wider text-indigo-950 uppercase">
            {title}
        </div>
    );
}

function FieldCell({
    label,
    value,
    fullWidth = false,
}: {
    label: string;
    value: React.ReactNode;
    fullWidth?: boolean;
}) {
    return (
        <div
            className={`flex border-b border-slate-200 last:border-b-0 sm:border-r ${
                fullWidth ? 'sm:col-span-2 sm:border-r-0' : ''
            }`}
        >
            <div className="w-2/5 shrink-0 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-600">
                {label}
            </div>
            <div className="flex-1 px-2.5 py-1.5 text-slate-900">{value}</div>
        </div>
    );
}
