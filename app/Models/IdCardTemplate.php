<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IdCardTemplate extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'cards_per_row' => 'integer',
        'show_photo' => 'boolean',
        'show_blood_group' => 'boolean',
        'show_father_name' => 'boolean',
        'show_guardian_phone' => 'boolean',
        'show_address' => 'boolean',
        'show_dob' => 'boolean',
        'show_watermark' => 'boolean',
        'show_qr_code' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Guarantee at least one default Bangladesh Student ID Card template exists.
     */
    public static function ensureDefault(?int $institutionId = null): self
    {
        $institutionId ??= Institution::current()->id;

        $existing = self::query()
            ->where('institution_id', $institutionId)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->first();

        if ($existing) {
            return $existing;
        }

        $template = new self;
        $template->forceFill([
            'institution_id' => $institutionId,
            'name' => 'Bangladesh Standard Vertical CR80 ID Card',
            'style' => 'classic_vertical',
            'orientation' => 'portrait',
            'header_title_en' => 'STUDENT IDENTITY CARD',
            'header_title_bn' => 'শিক্ষার্থী পরিচয়পত্র',
            'sub_header_en' => 'Official Student Pass',
            'accent_color' => '#1e3a8a',
            'cards_per_row' => 3,
            'show_photo' => true,
            'show_blood_group' => true,
            'show_father_name' => true,
            'show_guardian_phone' => true,
            'show_address' => false,
            'show_dob' => true,
            'show_watermark' => true,
            'show_qr_code' => true,
            'valid_until_label' => 'Valid until: December '.now()->format('Y'),
            'authority_label_en' => 'Headmaster / Principal',
            'authority_label_bn' => 'প্রধান শিক্ষক / অধ্যক্ষ',
            'back_notice_en' => 'If found, please return to the school office or call the campus contact number.',
            'is_default' => true,
        ])->save();

        return $template->fresh();
    }
}
