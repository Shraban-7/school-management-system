<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SchoolHoliday extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'start_date' => 'date',
        'end_date' => 'date',
        'is_active' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Check whether a given date falls on Bangladesh weekend (Friday/Saturday) or an active school holiday.
     */
    public static function isOffDay(CarbonInterface $date, ?int $institutionId = null): bool
    {
        if (in_array($date->dayOfWeek, [CarbonInterface::FRIDAY, CarbonInterface::SATURDAY], true)) {
            return true;
        }

        $institutionId ??= Institution::current()->id;
        $dateString = $date->toDateString();

        return self::query()
            ->where('institution_id', $institutionId)
            ->where('is_active', true)
            ->whereDate('start_date', '<=', $dateString)
            ->whereDate('end_date', '>=', $dateString)
            ->exists();
    }
}
