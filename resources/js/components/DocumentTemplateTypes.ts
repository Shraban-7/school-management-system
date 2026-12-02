export type DocumentType =
    | 'certificate'
    | 'transcript'
    | 'question_paper'
    | 'seat_plan'
    | 'class_routine';

export interface DocumentTemplateConfig {
    id?: number;
    document_type: DocumentType;
    name?: string;
    style: 'classic' | 'modern' | 'compact';
    header_title_en: string;
    header_title_bn: string | null;
    sub_header_en: string | null;
    sub_header_bn: string | null;
    accent_color: string;
    layout_mode: 'standard' | 'compact' | 'single' | 'two_column';
    cards_per_row: number;
    show_logo: boolean;
    show_watermark: boolean;
    show_seal: boolean;
    show_photo: boolean;
    show_bilingual: boolean;
    show_parents: boolean;
    body_text_en: string | null;
    body_text_bn: string | null;
    left_signature_label: string;
    middle_signature_label: string | null;
    right_signature_label: string;
    is_default?: boolean;
}

export interface DocumentTemplate extends DocumentTemplateConfig {
    id: number;
    name: string;
    is_default: boolean;
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, { label: string; labelBn: string }> = {
    certificate: { label: 'Certificates (TC / Testimonial / Studentship)', labelBn: 'সনদপত্র ও ছাড়পত্র' },
    transcript: { label: 'Result Transcript / Marksheet & PDF', labelBn: 'একাডেমিক ট্রান্সক্রিপ্ট' },
    question_paper: { label: 'Exam Question Paper', labelBn: 'পরীক্ষার প্রশ্নপত্র' },
    seat_plan: { label: 'Exam Hall Seat Plan', labelBn: 'আসন বিন্যাস' },
    class_routine: { label: 'Weekly Class Routine', labelBn: 'ক্লাস রুটিন' },
};

export const FALLBACK_DOCUMENT_TEMPLATES: Record<DocumentType, DocumentTemplateConfig> = {
    certificate: {
        document_type: 'certificate',
        name: 'Bangladesh Official Double-Border Certificate',
        style: 'classic',
        header_title_en: 'OFFICIAL CERTIFICATE',
        header_title_bn: 'প্রত্যয়নপত্র / প্রশংসাপত্র',
        sub_header_en: 'Office of the Principal / Headmaster',
        sub_header_bn: 'প্রধান শিক্ষকের কার্যালয়',
        accent_color: '#1e293b',
        layout_mode: 'standard',
        cards_per_row: 1,
        show_logo: true,
        show_watermark: true,
        show_seal: true,
        show_photo: false,
        show_bilingual: true,
        show_parents: true,
        body_text_en: 'We wish them every success in future academic and personal endeavors.',
        body_text_bn: 'আমরা তাঁর উজ্জ্বল ভবিষ্যৎ ও সার্বিক মঙ্গল কামনা করি।',
        left_signature_label: 'Prepared / Checked By',
        middle_signature_label: 'Official Seal',
        right_signature_label: 'Headmaster / Principal',
    },
    transcript: {
        document_type: 'transcript',
        name: 'Bangladesh Board-Format Academic Transcript',
        style: 'classic',
        header_title_en: 'ACADEMIC TRANSCRIPT',
        header_title_bn: 'একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র',
        sub_header_en: 'Examination Evaluation & Result Division',
        sub_header_bn: 'পরীক্ষা মূল্যায়ন ও ফলাফল শাখা',
        accent_color: '#1e3a8a',
        layout_mode: 'standard',
        cards_per_row: 1,
        show_logo: true,
        show_watermark: true,
        show_seal: true,
        show_photo: false,
        show_bilingual: true,
        show_parents: true,
        body_text_en: 'Grading follows Bangladesh NCTB / Education Board 5.00 GPA scale with component pass checks.',
        body_text_bn: null,
        left_signature_label: 'Prepared By',
        middle_signature_label: 'Class Teacher',
        right_signature_label: 'Headmaster / Principal',
    },
    question_paper: {
        document_type: 'question_paper',
        name: 'Bangladesh Board Standard Question Paper',
        style: 'classic',
        header_title_en: 'EXAMINATION QUESTION PAPER',
        header_title_bn: 'পরীক্ষার প্রশ্নপত্র',
        sub_header_en: 'Read the instructions carefully before answering.',
        sub_header_bn: 'উত্তর প্রদানের পূর্বে নির্দেশাবলি মনোযোগ সহকারে পড়ুন।',
        accent_color: '#0f172a',
        layout_mode: 'single',
        cards_per_row: 1,
        show_logo: true,
        show_watermark: true,
        show_seal: false,
        show_photo: false,
        show_bilingual: true,
        show_parents: false,
        body_text_en: 'Figures in the right-hand margin indicate full marks.',
        body_text_bn: 'ডানপাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।',
        left_signature_label: 'Question Setter',
        middle_signature_label: null,
        right_signature_label: 'Headmaster / Controller',
    },
    seat_plan: {
        document_type: 'seat_plan',
        name: 'Exam Hall Desk Sticker Grid (3 Per Row)',
        style: 'classic',
        header_title_en: 'EXAMINATION SEAT PLAN',
        header_title_bn: 'পরীক্ষার আসন বিন্যাস',
        sub_header_en: 'Hall Arrangement & Roll Allocation',
        sub_header_bn: 'কক্ষ ও আসন বণ্টন তালিকা',
        accent_color: '#0f766e',
        layout_mode: 'standard',
        cards_per_row: 3,
        show_logo: true,
        show_watermark: true,
        show_seal: true,
        show_photo: false,
        show_bilingual: true,
        show_parents: false,
        body_text_en: 'Please occupy only your assigned bench/seat 15 minutes before the bell.',
        body_text_bn: null,
        left_signature_label: 'Hall Superintendent',
        middle_signature_label: null,
        right_signature_label: 'Headmaster / Principal',
    },
    class_routine: {
        document_type: 'class_routine',
        name: 'Bangladesh Sun–Thu Weekly Timetable',
        style: 'classic',
        header_title_en: 'WEEKLY CLASS ROUTINE',
        header_title_bn: 'সাপ্তাহিক ক্লাস রুটিন',
        sub_header_en: 'Sunday to Thursday Class Schedule',
        sub_header_bn: 'রবিবার থেকে বৃহস্পতিবার শ্রেণি সময়সূচি',
        accent_color: '#4338ca',
        layout_mode: 'standard',
        cards_per_row: 1,
        show_logo: true,
        show_watermark: true,
        show_seal: true,
        show_photo: false,
        show_bilingual: true,
        show_parents: false,
        body_text_en: 'Students must arrive 10 minutes prior to 1st period assembly.',
        body_text_bn: 'শিক্ষার্থীদের প্রথম পিরিয়ডের ১০ মিনিট পূর্বে উপস্থিত হতে হবে।',
        left_signature_label: 'Routine Coordinator',
        middle_signature_label: null,
        right_signature_label: 'Headmaster / Principal',
    },
};
