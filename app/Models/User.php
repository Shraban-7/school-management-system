<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $guarded = ['*'];

    protected $hidden = ['password', 'remember_token'];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'role' => UserRole::class,
        'is_active' => 'boolean',
    ];

    public function hasRole(UserRole $role): bool
    {
        return $this->role === $role;
    }

    public function dashboardRoute(): string
    {
        return match ($this->role) {
            UserRole::ADMIN => route('admin.dashboard'),
            UserRole::HEADMASTER => route('headmaster.dashboard'),
            UserRole::TEACHER => route('teacher.dashboard'),
            UserRole::STUDENT => route('student.dashboard'),
            UserRole::STAFF => route('staff.dashboard'),
            UserRole::PARENT => route('parent.dashboard'),
            default => route('login'),
        };
    }

    /**
     * Students linked to this user when role = PARENT.
     */
    public function children(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'student_guardians')
            ->withPivot('relation')
            ->withTimestamps();
    }
}
