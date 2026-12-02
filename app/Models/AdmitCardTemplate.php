<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdmitCardTemplate extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'cards_per_page' => 'integer',
        'show_photo' => 'boolean',
        'show_schedule' => 'boolean',
        'show_seat_plan' => 'boolean',
        'show_fee_clearance' => 'boolean',
        'require_fee_clearance' => 'boolean',
        'show_watermark' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Guarantee at least one default Bangladesh Admit Card template exists.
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
            'name' => 'Bangladesh Classic Board Admit Card',
            'style' => 'classic_board',
            'header_title_en' => 'ADMIT CARD',
            'header_title_bn' => 'প্রবেশপত্র',
            'sub_header_en' => 'Office of the Controller of Examinations',
            'sub_header_bn' => 'পরীক্ষা নিয়ন্ত্রকের কার্যালয়',
            'accent_color' => '#1e3a8a',
            'paper_size' => 'A4',
            'cards_per_page' => 1,
            'show_photo' => true,
            'show_schedule' => true,
            'show_seat_plan' => true,
            'show_fee_clearance' => true,
            'require_fee_clearance' => false,
            'show_watermark' => true,
            'instructions_en' => "1. Students must enter the examination hall at least 15 minutes before the exam starts.\n2. Bringing mobile phones, smartwatches, or unauthorized papers is strictly prohibited.\n3. This admit card and school ID must be shown on demand to the invigilator.\n4. Without signature and school seal, this admit card will be considered invalid.",
            'instructions_bn' => "১। পরীক্ষা শুরুর অন্তত ১৫ মিনিট পূর্বে পরীক্ষার কক্ষে প্রবেশ করতে হবে।\n২। মোবাইল ফোন, স্মার্টওয়াচ বা অননুমোদিত কোনো কাগজপত্র সঙ্গে আনা সম্পূর্ণ নিষিদ্ধ।\n৩। পরীক্ষা কক্ষে পরিদর্শকের চাহিদামতো প্রবেশপত্র ও আইডি কার্ড প্রদর্শন করতে হবে।\n৪। প্রতিষ্ঠান প্রধানের স্বাক্ষর ও সিল ব্যতীত এই প্রবেশপত্র গ্রহণযোগ্য নয়।",
            'controller_title_en' => 'Headmaster / Principal',
            'controller_title_bn' => 'প্রধান শিক্ষক / অধ্যক্ষ',
            'class_teacher_label_en' => 'Class Teacher',
            'class_teacher_label_bn' => 'শ্রেণি শিক্ষক',
            'is_default' => true,
        ])->save();

        return $template->fresh();
    }
}
