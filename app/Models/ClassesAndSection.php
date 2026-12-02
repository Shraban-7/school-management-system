<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClassesAndSection extends Model
{
    protected $guarded = ['*'];

    protected $table = 'classes_and_sections';

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function classTeacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'class_teacher_id');
    }
}
