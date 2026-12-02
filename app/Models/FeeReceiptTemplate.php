<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeeReceiptTemplate extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'show_logo' => 'boolean',
        'show_watermark' => 'boolean',
        'show_father_name' => 'boolean',
        'show_invoice_breakdown' => 'boolean',
        'show_balance_due' => 'boolean',
        'show_amount_in_words' => 'boolean',
        'show_collected_by' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Guarantee at least one default Bangladesh Money Receipt template exists.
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
            'name' => 'Bangladesh Dual-Copy Money Receipt',
            'style' => 'standard_dual',
            'header_title_en' => 'MONEY RECEIPT',
            'header_title_bn' => 'টাকা প্রাপ্তির রসিদ',
            'sub_header_en' => 'Accounts & Finance Office',
            'sub_header_bn' => 'হিসাব ও অর্থ শাখা',
            'accent_color' => '#0f766e',
            'copy_mode' => 'dual',
            'show_logo' => true,
            'show_watermark' => true,
            'show_father_name' => true,
            'show_invoice_breakdown' => true,
            'show_balance_due' => true,
            'show_amount_in_words' => true,
            'show_collected_by' => true,
            'footer_note_en' => 'Fees once paid are non-refundable. Preserve this receipt as proof of payment.',
            'footer_note_bn' => 'একবার পরিশোধিত ফি ফেরতযোগ্য নয়। ভবিষ্যৎ প্রমাণের জন্য রসিদটি সংরক্ষণ করুন।',
            'officer_title_en' => 'Accounts Officer',
            'officer_title_bn' => 'হিসাবরক্ষক',
            'authority_title_en' => 'Headmaster / Principal',
            'authority_title_bn' => 'প্রধান শিক্ষক / অধ্যক্ষ',
            'is_default' => true,
        ])->save();

        return $template->fresh();
    }
}
