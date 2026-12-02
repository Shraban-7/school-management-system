<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Subject extends Model
{
    protected $guarded = ['*'];

    protected $table = 'subjects';

    protected $casts = [
        'full_marks' => 'decimal:1',
        'pass_marks' => 'decimal:1',
        'written_full_marks' => 'decimal:1',
        'written_pass_marks' => 'decimal:1',
        'mcq_full_marks' => 'decimal:1',
        'mcq_pass_marks' => 'decimal:1',
        'practical_full_marks' => 'decimal:1',
        'practical_pass_marks' => 'decimal:1',
        'is_active' => 'boolean',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }
}
