<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuestionPaperItem extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'sort_order' => 'integer',
        'marks' => 'decimal:1',
        'sub_questions' => 'array',
        'options' => 'array',
    ];

    public function questionPaper(): BelongsTo
    {
        return $this->belongsTo(QuestionPaper::class);
    }
}
