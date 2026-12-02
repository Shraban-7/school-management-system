<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends Model
{
    protected $guarded = ['*'];

    protected $casts = [
        'read_at' => 'datetime',
    ];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeForUser(Builder $query, User $user): Builder
    {
        $role = $user->role?->value;

        return $query->where(function (Builder $q) use ($user, $role): void {
            $q->where('user_id', $user->id)
                ->orWhere(function (Builder $broad) use ($role): void {
                    $broad->whereNull('user_id')
                        ->where(function (Builder $r) use ($role): void {
                            $r->whereNull('target_role');
                            if ($role) {
                                $r->orWhere('target_role', $role);
                            }
                        });
                });
        });
    }

    public static function notifyUser(
        User $user,
        string $title,
        string $body,
        string $category = 'system',
        ?string $linkUrl = null,
        ?int $institutionId = null,
    ): self {
        $notification = new self;
        $notification->forceFill([
            'institution_id' => $institutionId ?? Institution::current()->id,
            'user_id' => $user->id,
            'title' => $title,
            'body' => $body,
            'category' => $category,
            'link_url' => $linkUrl,
        ])->save();

        return $notification;
    }

    public static function notifyRole(
        string $role,
        string $title,
        string $body,
        string $category = 'system',
        ?string $linkUrl = null,
        ?int $institutionId = null,
    ): self {
        $notification = new self;
        $notification->forceFill([
            'institution_id' => $institutionId ?? Institution::current()->id,
            'target_role' => $role,
            'title' => $title,
            'body' => $body,
            'category' => $category,
            'link_url' => $linkUrl,
        ])->save();

        return $notification;
    }
}
