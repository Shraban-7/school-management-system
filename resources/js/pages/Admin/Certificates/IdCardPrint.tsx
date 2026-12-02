import { Head, Link, usePage } from '@inertiajs/react';
import {
    IdCardSheet,
    type IdCardSchoolInfo,
    type IdCardStudentData,
    type IdCardTemplateConfig,
} from '@/components/IdCardSheet';

interface Props {
    school?: IdCardSchoolInfo;
    template?: IdCardTemplateConfig;
    students: IdCardStudentData[];
    backUrl: string;
}

const FALLBACK_ID_TEMPLATE: IdCardTemplateConfig = {
    name: 'Bangladesh Standard Vertical CR80 ID Card',
    style: 'classic_vertical',
    orientation: 'portrait',
    header_title_en: 'STUDENT IDENTITY CARD',
    header_title_bn: 'শিক্ষার্থী পরিচয়পত্র',
    sub_header_en: 'Official Student Pass',
    accent_color: '#1e3a8a',
    cards_per_row: 3,
    show_photo: true,
    show_blood_group: true,
    show_father_name: true,
    show_guardian_phone: true,
    show_address: false,
    show_dob: true,
    show_watermark: true,
    show_qr_code: true,
    valid_until_label: 'Valid until: December 2026',
    authority_label_en: 'Headmaster / Principal',
    authority_label_bn: 'প্রধান শিক্ষক / অধ্যক্ষ',
    back_notice_en: 'If found, please return to the school office or call the campus contact number.',
};

export default function IdCardPrint({ school, template, students, backUrl }: Props) {
    const sharedSchool = (usePage().props as { school?: IdCardSchoolInfo }).school;
    const effectiveSchool = school ?? sharedSchool ?? {};
    const effectiveTemplate = template ?? FALLBACK_ID_TEMPLATE;

    const isLandscape =
        effectiveTemplate.style === 'landscape_smart' || effectiveTemplate.orientation === 'landscape';

    const gridCols = isLandscape
        ? 'grid-cols-1 md:grid-cols-2 print:grid-cols-2'
        : effectiveTemplate.cards_per_row === 2
          ? 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
          : effectiveTemplate.cards_per_row === 4
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3';

    return (
        <div className="min-h-screen bg-slate-100 p-2.5 sm:p-8 print:bg-white print:p-0">
            <Head title={`${effectiveTemplate.header_title_en} — Print`} />

            <div className="no-print mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:mb-6 sm:p-4">
                <div className="min-w-0">
                    <Link href={backUrl} className="text-sm font-semibold text-slate-700 hover:underline">
                        ← Back to Certificates
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Template: {effectiveTemplate.name || 'Default'} • {students.length} Student ID Card(s)
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:w-auto"
                >
                    Print ID Cards
                </button>
            </div>

            <div className={`mx-auto grid max-w-6xl gap-5 print:gap-4 ${gridCols}`}>
                {students.map((student) => (
                    <IdCardSheet
                        key={student.id}
                        school={effectiveSchool}
                        template={effectiveTemplate}
                        student={student}
                    />
                ))}
            </div>
        </div>
    );
}
