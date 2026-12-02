<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassRoutine extends Model
{
    protected $guarded = ['*'];

    /**
     * Bangladesh academic week (Sunday through Thursday, plus optional Saturday).
     *
     * @return list<string>
     */
    public static function weekDays(): array
    {
        return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'saturday'];
    }

    protected $casts = [
        'period_number' => 'integer',
        'is_break' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function academicSession(): BelongsTo
    {
        return $this->belongsTo(AcademicSession::class, 'session_id');
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(ClassesAndSection::class, 'class_id');
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }
}
