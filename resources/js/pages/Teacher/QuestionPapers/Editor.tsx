import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/layouts/DashboardLayout';
import AppIcon from '@/components/AppIcon';
import { useSidebarStack } from '@/composables/useNavStack';
import type { SidebarConfig } from '@/types/sidebar';

interface SubQuestion {
    label: string;
    text: string;
    marks: number;
}

interface QuestionItem {
    section_label: string;
    question_type: 'cq' | 'mcq' | 'short' | 'essay' | 'fill_blank';
    marks: number;
    stem_text: string;
    sub_questions: SubQuestion[];
    options: Record<string, string>;
    correct_answer: string;
}

interface Props {
    paper: {
        id: number;
        exam_id: number | null;
        subject_id: number;
        class_id: number | null;
        title_en: string;
        title_bn: string | null;
        language: 'bn' | 'en' | 'both';
        term_label: string | null;
        time_allowed_minutes: number;
        full_marks: number;
        pass_marks: number | null;
        instructions_en: string | null;
        instructions_bn: string | null;
        print_layout: 'single' | 'two_column';
        status: string;
        review_notes: string | null;
        attachment_name: string | null;
        items: QuestionItem[];
    } | null;
    exams: Array<{ id: number; name_en: string }>;
    subjects: Array<{ id: number; name_en: string; class_level: string; full_marks: number; pass_marks: number }>;
    classes: Array<{ id: number; label: string; class_level: string }>;
    routePrefix: string;
    sidebar: SidebarConfig;
}

export default function QuestionPaperEditor({ paper, exams, subjects, classes, routePrefix, sidebar }: Props) {
    const sidebarStack = useSidebarStack();
    useEffect(() => {
        sidebarStack.set(sidebar);
    }, [sidebar]);

    const errors = (usePage().props as { errors?: Record<string, string> }).errors ?? {};
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        exam_id: paper?.exam_id ? String(paper.exam_id) : exams[0]?.id ? String(exams[0].id) : '',
        subject_id: paper?.subject_id ? String(paper.subject_id) : subjects[0]?.id ? String(subjects[0].id) : '',
        class_id: paper?.class_id ? String(paper.class_id) : '',
        title_en: paper?.title_en ?? '',
        title_bn: paper?.title_bn ?? '',
        language: paper?.language ?? ('bn' as 'bn' | 'en' | 'both'),
        term_label: paper?.term_label ?? '',
        time_allowed_minutes: paper?.time_allowed_minutes ?? 150,
        full_marks: paper?.full_marks ?? 100,
        pass_marks: paper?.pass_marks ?? 33,
        instructions_en: paper?.instructions_en ?? 'Answer all questions cleanly. Figures in the right margin indicate full marks.',
        instructions_bn: paper?.instructions_bn ?? 'সকল প্রশ্নের উত্তর সুন্দর ও পরিচ্ছন্নভাবে লিখ। ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।',
        print_layout: paper?.print_layout ?? ('single' as 'single' | 'two_column'),
        attachment: null as File | null,
    });

    const [items, setItems] = useState<QuestionItem[]>(() =>
        paper?.items && paper.items.length > 0
            ? paper.items
            : [
                  {
                      section_label: 'Part A: Creative Questions (সৃজনশীল অংশ)',
                      question_type: 'cq',
                      marks: 10,
                      stem_text: '',
                      sub_questions: [
                          { label: 'ক', text: '', marks: 1 },
                          { label: 'খ', text: '', marks: 2 },
                          { label: 'গ', text: '', marks: 3 },
                          { label: 'ঘ', text: '', marks: 4 },
                      ],
                      options: {},
                      correct_answer: '',
                  },
              ],
    );

    function addItem(type: QuestionItem['question_type']) {
        if (type === 'cq') {
            setItems((prev) => [
                ...prev,
                {
                    section_label: 'Part A: Creative Questions (সৃজনশীল অংশ)',
                    question_type: 'cq',
                    marks: 10,
                    stem_text: '',
                    sub_questions: [
                        { label: 'ক', text: '', marks: 1 },
                        { label: 'খ', text: '', marks: 2 },
                        { label: 'গ', text: '', marks: 3 },
                        { label: 'ঘ', text: '', marks: 4 },
                    ],
                    options: {},
                    correct_answer: '',
                },
            ]);
        } else if (type === 'mcq') {
            setItems((prev) => [
                ...prev,
                {
                    section_label: 'Part B: Multiple Choice Questions (বহুনির্বাচনি অংশ)',
                    question_type: 'mcq',
                    marks: 1,
                    stem_text: '',
                    sub_questions: [],
                    options: { ক: '', খ: '', গ: '', ঘ: '' },
                    correct_answer: 'ক',
                },
            ]);
        } else {
            setItems((prev) => [
                ...prev,
                {
                    section_label: type === 'short' ? 'Short Questions (সংক্ষিপ্ত প্রশ্ন)' : 'Descriptive Questions (রচনামূলক)',
                    question_type: type,
                    marks: type === 'short' ? 2 : 5,
                    stem_text: '',
                    sub_questions: [],
                    options: {},
                    correct_answer: '',
                },
            ]);
        }
    }

    function updateItem(idx: number, patch: Partial<QuestionItem>) {
        setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
    }

    function updateSubQuestion(idx: number, subIdx: number, field: keyof SubQuestion, val: string | number) {
        setItems((prev) =>
            prev.map((it, i) => {
                if (i !== idx) return it;
                const nextSubs = it.sub_questions.map((sub, si) => (si === subIdx ? { ...sub, [field]: val } : sub));
                return { ...it, sub_questions: nextSubs };
            }),
        );
    }

    function removeItem(idx: number) {
        setItems((prev) => prev.filter((_, i) => i !== idx));
    }

    function submitPaper(submitNow: boolean) {
        setSaving(true);
        const payload = {
            ...form,
            exam_id: form.exam_id || null,
            class_id: form.class_id || null,
            submit_now: submitNow,
            items,
            ...(paper ? { _method: 'put' } : {}),
        };

        router.post(paper ? `${routePrefix}/${paper.id}` : routePrefix, payload as never, {
            forceFormData: true,
            onFinish: () => setSaving(false),
        });
    }

    const totalComposedMarks = items.reduce((acc, it) => acc + Number(it.marks || 0), 0);

    return (
        <DashboardLayout>
            <Head title={paper ? `Edit Question Paper` : 'Create Question Paper'} />

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <Link href={routePrefix} className="text-xs font-semibold text-accent-600 hover:underline">
                            ← Back to Question Papers
                        </Link>
                        <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                            {paper ? 'Edit Examination Question Paper' : 'Compose Examination Question Paper'}
                        </h1>
                        <p className="text-xs text-slate-500">
                            Supports Bangladesh NCTB CQ (সৃজনশীল ক-খ-গ-ঘ), MCQ (বহুনির্বাচনি), Short Questions, and direct Exam Hall Print.
                        </p>
                    </div>
                    {paper && (
                        <Link
                            href={`${routePrefix}/${paper.id}/print`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            <AppIcon name="eye" className="h-4 w-4" />
                            Open Print Studio
                        </Link>
                    )}
                </header>

                {Object.keys(errors).length > 0 && (
                    <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700">
                        {Object.values(errors).map((err, i) => (
                            <div key={i}>{err}</div>
                        ))}
                    </div>
                )}

                <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Examination</label>
                        <select
                            value={form.exam_id}
                            onChange={(e) => setForm({ ...form, exam_id: e.target.value })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            <option value="">General / Class Test</option>
                            {exams.map((ex) => (
                                <option key={ex.id} value={ex.id}>
                                    {ex.name_en}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Class / Section</label>
                        <select
                            value={form.class_id}
                            onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            <option value="">Any Section of Subject Level</option>
                            {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Subject *</label>
                        <select
                            required
                            value={form.subject_id}
                            onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            {subjects.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name_en} (Class {s.class_level})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-500">Paper Title (English) *</label>
                        <input
                            type="text"
                            required
                            placeholder="e.g. Bangla 1st Paper — Half Yearly Examination 2026"
                            value={form.title_en}
                            onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">শিরোনাম (বাংলা - ঐচ্ছিক)</label>
                        <input
                            type="text"
                            placeholder="বাংলা প্রথম পত্র প্রশ্নপত্র"
                            value={form.title_bn}
                            onChange={(e) => setForm({ ...form, title_bn: e.target.value })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500">Paper Language</label>
                        <select
                            value={form.language}
                            onChange={(e) => setForm({ ...form, language: e.target.value as 'bn' | 'en' | 'both' })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                            <option value="bn">Bangla (বাংলা)</option>
                            <option value="en">English Version / Medium</option>
                            <option value="both">Bilingual (Bangla &amp; English)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Time Allowed (Minutes)</label>
                        <input
                            type="number"
                            min={10}
                            value={form.time_allowed_minutes}
                            onChange={(e) => setForm({ ...form, time_allowed_minutes: Number(e.target.value) })}
                            className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Full Marks</label>
                            <input
                                type="number"
                                min={1}
                                value={form.full_marks}
                                onChange={(e) => setForm({ ...form, full_marks: Number(e.target.value) })}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-500">Print Columns</label>
                            <select
                                value={form.print_layout}
                                onChange={(e) => setForm({ ...form, print_layout: e.target.value as 'single' | 'two_column' })}
                                className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                            >
                                <option value="single">1 Column</option>
                                <option value="two_column">2 Columns</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500">নির্দেশনা (বাংলা)</label>
                        <textarea
                            rows={2}
                            value={form.instructions_bn}
                            onChange={(e) => setForm({ ...form, instructions_bn: e.target.value })}
                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Instructions (English)</label>
                        <textarea
                            rows={2}
                            value={form.instructions_en}
                            onChange={(e) => setForm({ ...form, instructions_en: e.target.value })}
                            className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-500">Optional PDF / Word Attachment</label>
                        <input
                            type="file"
                            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                            onChange={(e) => setForm({ ...form, attachment: e.target.files?.[0] ?? null })}
                            className="mt-1 block w-full text-xs text-slate-600"
                        />
                        {paper?.attachment_name && (
                            <p className="mt-1 text-[11px] text-emerald-700">Attached: {paper.attachment_name}</p>
                        )}
                    </div>
                </section>

                {/* Question Builder */}
                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            Questions ({items.length}) — Composed Marks: {totalComposedMarks} / {form.full_marks}
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => addItem('cq')}
                                className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                            >
                                + Add CQ (সৃজনশীল)
                            </button>
                            <button
                                type="button"
                                onClick={() => addItem('mcq')}
                                className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                                + Add MCQ (বহুনির্বাচনি)
                            </button>
                            <button
                                type="button"
                                onClick={() => addItem('short')}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                + Short Question
                            </button>
                            <button
                                type="button"
                                onClick={() => addItem('essay')}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                            >
                                + Essay / Broad
                            </button>
                        </div>
                    </div>

                    {items.map((item, idx) => (
                        <div key={idx} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                                    Question #{idx + 1} ({item.question_type.toUpperCase()})
                                </span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder="Section header"
                                        value={item.section_label}
                                        onChange={(e) => updateItem(idx, { section_label: e.target.value })}
                                        className="h-8 w-56 rounded border border-slate-300 px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                    />
                                    <label className="text-xs text-slate-500">
                                        Marks:
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="0.5"
                                            value={item.marks}
                                            onChange={(e) => updateItem(idx, { marks: Number(e.target.value) })}
                                            className="ml-1 h-8 w-16 rounded border border-slate-300 px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => removeItem(idx)}
                                        className="text-xs font-medium text-rose-600 hover:underline"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500">
                                    {item.question_type === 'cq' ? 'উদ্দীপক / Stem Text *' : 'Question Text *'}
                                </label>
                                <textarea
                                    rows={2}
                                    required
                                    value={item.stem_text}
                                    onChange={(e) => updateItem(idx, { stem_text: e.target.value })}
                                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>

                            {item.question_type === 'cq' && (
                                <div className="grid gap-2 pl-3 border-l-2 border-indigo-200">
                                    {item.sub_questions.map((sub, subIdx) => (
                                        <div key={subIdx} className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={sub.label}
                                                onChange={(e) => updateSubQuestion(idx, subIdx, 'label', e.target.value)}
                                                className="h-8 w-12 rounded border border-slate-300 px-2 text-center text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                                            />
                                            <input
                                                type="text"
                                                placeholder={`Sub-question (${sub.label})`}
                                                value={sub.text}
                                                onChange={(e) => updateSubQuestion(idx, subIdx, 'text', e.target.value)}
                                                className="h-8 flex-1 rounded border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                            />
                                            <input
                                                type="number"
                                                step="0.5"
                                                value={sub.marks}
                                                onChange={(e) => updateSubQuestion(idx, subIdx, 'marks', Number(e.target.value))}
                                                className="h-8 w-16 rounded border border-slate-300 px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {item.question_type === 'mcq' && (
                                <div className="space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-950/50">
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {['ক', 'খ', 'গ', 'ঘ'].map((optKey) => (
                                            <div key={optKey} className="flex items-center gap-2">
                                                <span className="text-xs font-bold">{optKey})</span>
                                                <input
                                                    type="text"
                                                    placeholder={`Option ${optKey}`}
                                                    value={item.options[optKey] ?? ''}
                                                    onChange={(e) =>
                                                        updateItem(idx, {
                                                            options: { ...item.options, [optKey]: e.target.value },
                                                        })
                                                    }
                                                    className="h-8 flex-1 rounded border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    <div className="flex items-center gap-2 text-xs">
                                        <span className="font-medium text-slate-600">Answer Key (সঠিক উত্তর):</span>
                                        <select
                                            value={item.correct_answer}
                                            onChange={(e) => updateItem(idx, { correct_answer: e.target.value })}
                                            className="h-8 rounded border border-slate-300 px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                                        >
                                            <option value="ক">ক</option>
                                            <option value="খ">খ</option>
                                            <option value="গ">গ</option>
                                            <option value="ঘ">ঘ</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {['short', 'essay', 'fill_blank'].includes(item.question_type) && (
                                <div>
                                    <label className="block text-xs text-slate-500">Model Answer / Marking Rubric (Optional — only shown in Answer Key Print)</label>
                                    <input
                                        type="text"
                                        value={item.correct_answer}
                                        onChange={(e) => updateItem(idx, { correct_answer: e.target.value })}
                                        className="mt-1 h-8 w-full rounded border border-slate-300 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                                    />
                                </div>
                            )}
                        </div>
                    ))}
                </section>

                <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitPaper(false)}
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                        {saving ? 'Saving…' : 'Save Draft'}
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitPaper(true)}
                        className="rounded-lg bg-accent-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-700 disabled:opacity-50"
                    >
                        {saving ? 'Submitting…' : 'Submit for Exam Review & Print'}
                    </button>
                </footer>
            </div>
        </DashboardLayout>
    );
}
