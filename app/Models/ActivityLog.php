<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ActivityLog extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'metadata' => 'array',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function record(
        ?User $actor,
        string $action,
        ?string $target = null,
        ?string $subjectType = null,
        ?int $subjectId = null,
        ?string $ipAddress = null,
        array $metadata = [],
        ?int $institutionId = null,
    ): void {
        try {
            $log = new self;
            $log->forceFill([
                'institution_id' => $institutionId ?? Institution::current()->id,
                'user_id' => $actor?->id,
                'actor_name' => $actor?->name ?? 'System',
                'action' => $action,
                'target' => $target,
                'subject_type' => $subjectType,
                'subject_id' => $subjectId,
                'ip_address' => $ipAddress ?? request()?->ip(),
                'metadata' => empty($metadata) ? null : $metadata,
            ])->save();
        } catch (\Throwable) {
            // Do not fail primary user actions if logging hits an unexpected state.
        }
    }
}
