import { useForm } from '@inertiajs/react';
import React, { useEffect } from 'react';
import AppIcon from '@/components/AppIcon';
import {
    DOCUMENT_TYPE_LABELS,
    FALLBACK_DOCUMENT_TEMPLATES,
    type DocumentTemplate,
    type DocumentTemplateConfig,
    type DocumentType,
} from '@/components/DocumentTemplateTypes';

interface Props {
    open: boolean;
    documentType: DocumentType;
    editingTemplate: DocumentTemplate | null;
    onClose: () => void;
    renderPreview: (draft: DocumentTemplateConfig) => React.ReactNode;
}

export function DocumentTemplateStudioModal({
    open,
    documentType,
    editingTemplate,
    onClose,
    renderPreview,
}: Props) {
    const baseDefault = FALLBACK_DOCUMENT_TEMPLATES[documentType];
    const [mobileTab, setMobileTab] = React.useState<'edit' | 'preview'>('edit');

    const form = useForm({
        document_type: documentType,
        name: editingTemplate?.name ?? `${baseDefault.name} Copy`,
        style: editingTemplate?.style ?? baseDefault.style,
        header_title_en: editingTemplate?.header_title_en ?? baseDefault.header_title_en,
        header_title_bn: editingTemplate?.header_title_bn ?? (baseDefault.header_title_bn ?? ''),
        sub_header_en: editingTemplate?.sub_header_en ?? (baseDefault.sub_header_en ?? ''),
        sub_header_bn: editingTemplate?.sub_header_bn ?? (baseDefault.sub_header_bn ?? ''),
        accent_color: editingTemplate?.accent_color ?? baseDefault.accent_color,
        layout_mode: editingTemplate?.layout_mode ?? baseDefault.layout_mode,
        cards_per_row: editingTemplate?.cards_per_row ?? baseDefault.cards_per_row,
        show_logo: editingTemplate?.show_logo ?? baseDefault.show_logo,
        show_watermark: editingTemplate?.show_watermark ?? baseDefault.show_watermark,
        show_seal: editingTemplate?.show_seal ?? baseDefault.show_seal,
        show_photo: editingTemplate?.show_photo ?? baseDefault.show_photo,
        show_bilingual: editingTemplate?.show_bilingual ?? baseDefault.show_bilingual,
        show_parents: editingTemplate?.show_parents ?? baseDefault.show_parents,
        body_text_en: editingTemplate?.body_text_en ?? (baseDefault.body_text_en ?? ''),
        body_text_bn: editingTemplate?.body_text_bn ?? (baseDefault.body_text_bn ?? ''),
        left_signature_label: editingTemplate?.left_signature_label ?? baseDefault.left_signature_label,
        middle_signature_label: editingTemplate?.middle_signature_label ?? (baseDefault.middle_signature_label ?? ''),
        right_signature_label: editingTemplate?.right_signature_label ?? baseDefault.right_signature_label,
        is_default: editingTemplate?.is_default ?? false,
    });

    useEffect(() => {
        if (!open) return;
        const src = editingTemplate ?? FALLBACK_DOCUMENT_TEMPLATES[documentType];
        form.setData({
            document_type: documentType,
            name: editingTemplate ? editingTemplate.name : `Custom ${DOCUMENT_TYPE_LABELS[documentType].label.split('(')[0].trim()} Template`,
            style: src.style,
            header_title_en: src.header_title_en,
            header_title_bn: src.header_title_bn ?? '',
            sub_header_en: src.sub_header_en ?? '',
            sub_header_bn: src.sub_header_bn ?? '',
            accent_color: src.accent_color,
            layout_mode: src.layout_mode,
            cards_per_row: src.cards_per_row,
            show_logo: src.show_logo,
            show_watermark: src.show_watermark,
            show_seal: src.show_seal,
            show_photo: src.show_photo,
            show_bilingual: src.show_bilingual,
            show_parents: src.show_parents,
            body_text_en: src.body_text_en ?? '',
            body_text_bn: src.body_text_bn ?? '',
            left_signature_label: src.left_signature_label,
            middle_signature_label: src.middle_signature_label ?? '',
            right_signature_label: src.right_signature_label,
            is_default: editingTemplate ? editingTemplate.is_default : false,
        });
    }, [open, editingTemplate, documentType]);

    if (!open) {
        return null;
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        if (editingTemplate?.id) {
            form.put(`/admin/document-templates/${editingTemplate.id}`, {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
        } else {
            form.post('/admin/document-templates', {
                preserveScroll: true,
                onSuccess: () => onClose(),
            });
        }
    }

    const typeMeta = DOCUMENT_TYPE_LABELS[documentType];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2 sm:p-4">
            <form
                onSubmit={submit}
                className="flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900"
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:items-center sm:px-6 sm:py-4 dark:border-slate-800">
                    <div className="min-w-0">
                        <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                            {editingTemplate ? `Customize ${typeMeta.label}` : `New ${typeMeta.label} Template`}
                        </h2>
                        <p className="hidden text-xs text-slate-500 sm:block">
                            Edit layout, headers, accent color, and institutional signatures on the left — live preview updates immediately on the right.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close studio"
                        className="shrink-0 rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                        <AppIcon name="close" className="h-4 w-4" />
                    </button>
                </div>

                {/* Mobile Edit vs Live Preview Switcher */}
                <div className="flex border-b border-slate-200 bg-slate-50 px-4 py-2 lg:hidden dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
                        <button
                            type="button"
                            onClick={() => setMobileTab('edit')}
                            className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                mobileTab === 'edit'
                                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                    : 'text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            Settings
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileTab('preview')}
                            className={`rounded-md py-1.5 text-xs font-semibold transition ${
                                mobileTab === 'preview'
                                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                    : 'text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            Live Preview
                        </button>
                    </div>
                </div>

                <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
                    <div
                        className={`space-y-4 border-b border-slate-200 p-4 sm:p-5 lg:col-span-5 lg:block lg:border-r lg:border-b-0 dark:border-slate-800 ${
                            mobileTab === 'edit' ? 'block' : 'hidden'
                        }`}
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Template Name</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Visual Style</label>
                                <select
                                    value={form.data.style}
                                    onChange={(e) => form.setData('style', e.target.value as DocumentTemplateConfig['style'])}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                >
                                    <option value="classic">Classic Official Institutional</option>
                                    <option value="modern">Modern Accent Banner</option>
                                    <option value="compact">Compact Paper Saver</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Header Title (EN)</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.header_title_en}
                                    onChange={(e) => form.setData('header_title_en', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Header Title (বাংলা)</label>
                                <input
                                    type="text"
                                    value={form.data.header_title_bn}
                                    onChange={(e) => form.setData('header_title_bn', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Sub-header (EN)</label>
                                <input
                                    type="text"
                                    value={form.data.sub_header_en}
                                    onChange={(e) => form.setData('sub_header_en', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Accent Color</label>
                                <input
                                    type="color"
                                    value={form.data.accent_color}
                                    onChange={(e) => form.setData('accent_color', e.target.value)}
                                    className="mt-1 h-9 w-full cursor-pointer rounded-md border border-slate-300 p-1"
                                />
                            </div>

                            {documentType === 'question_paper' && (
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Question Columns</label>
                                    <select
                                        value={form.data.layout_mode}
                                        onChange={(e) =>
                                            form.setData('layout_mode', e.target.value as DocumentTemplateConfig['layout_mode'])
                                        }
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        <option value="single">Single Column A4</option>
                                        <option value="two_column">Two Columns (Board / Economy)</option>
                                    </select>
                                </div>
                            )}

                            {documentType === 'seat_plan' && (
                                <div>
                                    <label className="block text-xs font-medium text-slate-500">Stickers Per Row</label>
                                    <select
                                        value={form.data.cards_per_row}
                                        onChange={(e) => form.setData('cards_per_row', Number(e.target.value))}
                                        className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                                    >
                                        <option value={2}>2 Per Row (Large Desk Card)</option>
                                        <option value={3}>3 Per Row (Standard)</option>
                                        <option value={4}>4 Per Row (Compact Tags)</option>
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-medium text-slate-500">Left Signature Label</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.left_signature_label}
                                    onChange={(e) => form.setData('left_signature_label', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Right Signature Label</label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.right_signature_label}
                                    onChange={(e) => form.setData('right_signature_label', e.target.value)}
                                    className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2 dark:text-slate-200">
                            {[
                                ['show_logo', 'Show School Logo'],
                                ['show_watermark', 'Show School Watermark'],
                                ['show_seal', 'Show Circular Seal'],
                                ['show_bilingual', 'Bilingual Labels (EN/BN)'],
                                ...(documentType === 'certificate' || documentType === 'transcript'
                                    ? [['show_parents', "Show Parents' Names"]]
                                    : []),
                                ...(documentType === 'certificate' ? [['show_photo', 'Show Student Photo']] : []),
                                ['is_default', 'Set as Default Template'],
                            ].map(([field, label]) => (
                                <label key={field} className="flex items-center gap-2 rounded border border-slate-200 p-2 dark:border-slate-700">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(form.data[field as keyof typeof form.data])}
                                        onChange={(e) => form.setData(field as keyof typeof form.data, e.target.checked as never)}
                                    />
                                    <span>{label}</span>
                                </label>
                            ))}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Footer Note / Remarks (EN)</label>
                                <textarea
                                    rows={2}
                                    value={form.data.body_text_en}
                                    onChange={(e) => form.setData('body_text_en', e.target.value)}
                                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500">Footer Note / Remarks (বাংলা)</label>
                                <textarea
                                    rows={2}
                                    value={form.data.body_text_bn}
                                    onChange={(e) => form.setData('body_text_bn', e.target.value)}
                                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                                />
                            </div>
                        </div>
                    </div>

                    <div
                        className={`min-w-0 overflow-auto bg-slate-100 p-3 sm:p-5 lg:col-span-7 lg:block dark:bg-slate-950 ${
                            mobileTab === 'preview' ? 'block' : 'hidden'
                        }`}
                    >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                                Live Studio Preview ({typeMeta.labelBn})
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
                                {form.data.style} Style
                            </span>
                        </div>
                        <div className="w-full min-w-0">{renderPreview(form.data)}</div>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white hover:bg-accent-700"
                    >
                        {form.processing ? 'Saving…' : 'Save Custom Template'}
                    </button>
                </div>
            </form>
        </div>
    );
}
