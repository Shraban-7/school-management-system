<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentTemplate extends Model
{
    protected $guarded = ['*'];

    public const TYPE_CERTIFICATE = 'certificate';

    public const TYPE_TRANSCRIPT = 'transcript';

    public const TYPE_QUESTION_PAPER = 'question_paper';

    public const TYPE_SEAT_PLAN = 'seat_plan';

    public const TYPE_CLASS_ROUTINE = 'class_routine';

    /**
     * @var list<string>
     */
    public const TYPES = [
        self::TYPE_CERTIFICATE,
        self::TYPE_TRANSCRIPT,
        self::TYPE_QUESTION_PAPER,
        self::TYPE_SEAT_PLAN,
        self::TYPE_CLASS_ROUTINE,
    ];

    protected $casts = [
        'cards_per_row' => 'integer',
        'show_logo' => 'boolean',
        'show_watermark' => 'boolean',
        'show_seal' => 'boolean',
        'show_photo' => 'boolean',
        'show_bilingual' => 'boolean',
        'show_parents' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Default seed definitions per document family.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function defaultDefinitions(): array
    {
        return [
            self::TYPE_CERTIFICATE => [
                'name' => 'Bangladesh Official Double-Border Certificate',
                'style' => 'classic',
                'header_title_en' => 'OFFICIAL CERTIFICATE',
                'header_title_bn' => 'প্রত্যয়নপত্র / প্রশংসাপত্র',
                'sub_header_en' => 'Office of the Principal / Headmaster',
                'sub_header_bn' => 'প্রধান শিক্ষকের কার্যালয়',
                'accent_color' => '#1e293b',
                'layout_mode' => 'standard',
                'cards_per_row' => 1,
                'show_logo' => true,
                'show_watermark' => true,
                'show_seal' => true,
                'show_photo' => false,
                'show_bilingual' => true,
                'show_parents' => true,
                'body_text_en' => 'We wish them every success in future academic and personal endeavors.',
                'body_text_bn' => 'আমরা তাঁর উজ্জ্বল ভবিষ্যৎ ও সার্বিক মঙ্গল কামনা করি।',
                'left_signature_label' => 'Prepared / Checked By',
                'middle_signature_label' => 'Official Seal',
                'right_signature_label' => 'Headmaster / Principal',
            ],
            self::TYPE_TRANSCRIPT => [
                'name' => 'Bangladesh Board-Format Academic Transcript',
                'style' => 'classic',
                'header_title_en' => 'ACADEMIC TRANSCRIPT',
                'header_title_bn' => 'একাডেমিক ট্রান্সক্রিপ্ট / নম্বরপত্র',
                'sub_header_en' => 'Examination Evaluation & Result Division',
                'sub_header_bn' => 'পরীক্ষা মূল্যায়ন ও ফলাফল শাখা',
                'accent_color' => '#1e3a8a',
                'layout_mode' => 'standard',
                'cards_per_row' => 1,
                'show_logo' => true,
                'show_watermark' => true,
                'show_seal' => true,
                'show_photo' => false,
                'show_bilingual' => true,
                'show_parents' => true,
                'body_text_en' => 'Grading follows Bangladesh NCTB / Education Board 5.00 GPA scale with component pass checks.',
                'body_text_bn' => null,
                'left_signature_label' => 'Prepared By',
                'middle_signature_label' => 'Class Teacher',
                'right_signature_label' => 'Headmaster / Principal',
            ],
            self::TYPE_QUESTION_PAPER => [
                'name' => 'Bangladesh Board Standard Question Paper',
                'style' => 'classic',
                'header_title_en' => 'EXAMINATION QUESTION PAPER',
                'header_title_bn' => 'পরীক্ষার প্রশ্নপত্র',
                'sub_header_en' => 'Read the instructions carefully before answering.',
                'sub_header_bn' => 'উত্তর প্রদানের পূর্বে নির্দেশাবলি মনোযোগ সহকারে পড়ুন।',
                'accent_color' => '#0f172a',
                'layout_mode' => 'single',
                'cards_per_row' => 1,
                'show_logo' => true,
                'show_watermark' => true,
                'show_seal' => false,
                'show_photo' => false,
                'show_bilingual' => true,
                'show_parents' => false,
                'body_text_en' => 'Figures in the right-hand margin indicate full marks.',
                'body_text_bn' => 'ডানপাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।',
                'left_signature_label' => 'Question Setter',
                'middle_signature_label' => null,
                'right_signature_label' => 'Headmaster / Controller',
            ],
            self::TYPE_SEAT_PLAN => [
                'name' => 'Exam Hall Desk Sticker Grid (3 Per Row)',
                'style' => 'classic',
                'header_title_en' => 'EXAMINATION SEAT PLAN',
                'header_title_bn' => 'পরীক্ষার আসন বিন্যাস',
                'sub_header_en' => 'Hall Arrangement & Roll Allocation',
                'sub_header_bn' => 'কক্ষ ও আসন বণ্টন তালিকা',
                'accent_color' => '#0f766e',
                'layout_mode' => 'standard',
                'cards_per_row' => 3,
                'show_logo' => true,
                'show_watermark' => true,
                'show_seal' => true,
                'show_photo' => false,
                'show_bilingual' => true,
                'show_parents' => false,
                'body_text_en' => 'Please occupy only your assigned bench/seat 15 minutes before the bell.',
                'body_text_bn' => null,
                'left_signature_label' => 'Hall Superintendent',
                'middle_signature_label' => null,
                'right_signature_label' => 'Headmaster / Principal',
            ],
            self::TYPE_CLASS_ROUTINE => [
                'name' => 'Bangladesh Sun–Thu Weekly Timetable',
                'style' => 'classic',
                'header_title_en' => 'WEEKLY CLASS ROUTINE',
                'header_title_bn' => 'সাপ্তাহিক ক্লাস রুটিন',
                'sub_header_en' => 'Sunday to Thursday Class Schedule',
                'sub_header_bn' => 'রবিবার থেকে বৃহস্পতিবার শ্রেণি সময়সূচি',
                'accent_color' => '#4338ca',
                'layout_mode' => 'standard',
                'cards_per_row' => 1,
                'show_logo' => true,
                'show_watermark' => true,
                'show_seal' => true,
                'show_photo' => false,
                'show_bilingual' => true,
                'show_parents' => false,
                'body_text_en' => 'Students must arrive 10 minutes prior to 1st period assembly.',
                'body_text_bn' => 'শিক্ষার্থীদের প্রথম পিরিয়ডের ১০ মিনিট পূর্বে উপস্থিত হতে হবে।',
                'left_signature_label' => 'Routine Coordinator',
                'middle_signature_label' => null,
                'right_signature_label' => 'Headmaster / Principal',
            ],
        ];
    }

    public static function ensureDefaultForType(string $type, ?int $institutionId = null): self
    {
        if (! in_array($type, self::TYPES, true)) {
            $type = self::TYPE_CERTIFICATE;
        }

        $institutionId ??= Institution::current()->id;

        $existing = self::query()
            ->where('institution_id', $institutionId)
            ->where('document_type', $type)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->first();

        if ($existing) {
            return $existing;
        }

        $defaults = self::defaultDefinitions()[$type];

        $template = new self;
        $template->forceFill([
            ...$defaults,
            'institution_id' => $institutionId,
            'document_type' => $type,
            'is_default' => true,
        ])->save();

        return $template->fresh();
    }

    public static function ensureDefaults(?int $institutionId = null): void
    {
        $institutionId ??= Institution::current()->id;

        foreach (self::TYPES as $type) {
            self::ensureDefaultForType($type, $institutionId);
        }
    }

    /**
     * @return Collection<int, self>
     */
    public static function templatesFor(string $type, ?int $institutionId = null): Collection
    {
        $institutionId ??= Institution::current()->id;
        self::ensureDefaultForType($type, $institutionId);

        return self::query()
            ->where('institution_id', $institutionId)
            ->where('document_type', $type)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get();
    }

    public static function resolveForRequest(string $type, ?int $templateId, ?int $institutionId = null): self
    {
        $institutionId ??= Institution::current()->id;
        $default = self::ensureDefaultForType($type, $institutionId);

        if (! $templateId) {
            return $default;
        }

        return self::query()
            ->where('institution_id', $institutionId)
            ->where('document_type', $type)
            ->find($templateId) ?? $default;
    }
}
