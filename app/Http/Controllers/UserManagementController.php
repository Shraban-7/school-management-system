<?php

namespace App\Http\Controllers;

use App\Enums\UserRole;
use App\Helpers\BangladeshPhone;
use App\Models\ActivityLog;
use App\Models\Institution;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserManagementController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')],
            'phone' => [
                'required',
                'string',
                'max:32',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim((string) $value)) ?? '';
                    if (! BangladeshPhone::isValid($cleaned)) {
                        $fail('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');

                        return;
                    }

                    if (User::query()->whereIn('phone', BangladeshPhone::variants($cleaned))->exists()) {
                        $fail('This phone number is already registered.');
                    }
                },
            ],
            'role' => [
                'required',
                Rule::enum(UserRole::class),
                Rule::notIn([UserRole::ADMIN->value]),
            ],
            'password' => ['required', 'string', Password::min(8)],
            'is_active' => ['boolean'],
        ]);

        $normalizedPhone = BangladeshPhone::normalize($validated['phone']) ?? trim($validated['phone']);
        $role = $validated['role'] === UserRole::PARENT->value
            ? UserRole::STUDENT
            : UserRole::from($validated['role']);

        $user = new User;
        $user->forceFill([
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'phone' => $normalizedPhone,
            'role' => $role,
            'password' => $validated['password'],
            'is_active' => $request->boolean('is_active', true),
        ])->save();

        ActivityLog::record($request->user(), 'created user account', "{$user->name} ({$user->role->value})", User::class, $user->id);

        return back()->with('flash.message', "User {$user->name} created successfully.");
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        if ($user->role === UserRole::ADMIN) {
            return back()->withErrors(['role' => 'Admin / Super Admin accounts cannot be modified.']);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => [
                'required',
                'string',
                'max:32',
                function (string $attribute, mixed $value, \Closure $fail) use ($user): void {
                    $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim((string) $value)) ?? '';
                    if (! BangladeshPhone::isValid($cleaned)) {
                        $fail('Please enter a valid Bangladesh mobile number.');

                        return;
                    }

                    $exists = User::query()
                        ->where('id', '!=', $user->id)
                        ->whereIn('phone', BangladeshPhone::variants($cleaned))
                        ->exists();

                    if ($exists) {
                        $fail('This phone number is already registered to another user.');
                    }
                },
            ],
            'role' => [
                'required',
                Rule::enum(UserRole::class),
                Rule::notIn([UserRole::ADMIN->value]),
            ],
            'password' => ['nullable', 'string', Password::min(8)],
            'is_active' => ['boolean'],
        ]);

        if ($user->id === $request->user()->id && ! $request->boolean('is_active', true)) {
            return back()->withErrors(['is_active' => 'You cannot deactivate your own active admin account.']);
        }

        $role = $validated['role'] === UserRole::PARENT->value
            ? UserRole::STUDENT
            : UserRole::from($validated['role']);

        $attributes = [
            'name' => $validated['name'],
            'email' => $validated['email'] ?? null,
            'phone' => BangladeshPhone::normalize($validated['phone']) ?? trim($validated['phone']),
            'role' => $role,
            'is_active' => $request->boolean('is_active', true),
        ];

        if (filled($validated['password'] ?? null)) {
            $attributes['password'] = $validated['password'];
        }

        $user->forceFill($attributes)->save();

        ActivityLog::record($request->user(), 'updated user account', "{$user->name} ({$user->role->value})", User::class, $user->id);

        return back()->with('flash.message', "User {$user->name} updated successfully.");
    }

    public function toggleStatus(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id || $user->role === UserRole::ADMIN) {
            return back()->withErrors(['user' => 'Admin / Super Admin accounts cannot be deactivated.']);
        }

        $user->forceFill(['is_active' => ! $user->is_active])->save();

        ActivityLog::record(
            $request->user(),
            $user->is_active ? 'enabled user' : 'disabled user',
            $user->email ?: $user->phone,
            User::class,
            $user->id
        );

        return back()->with('flash.message', 'User status updated.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()->id || $user->role === UserRole::ADMIN) {
            return back()->withErrors(['user' => 'Admin / Super Admin accounts cannot be deleted.']);
        }

        $label = $user->name;
        $user->delete();

        ActivityLog::record($request->user(), 'deleted user account', $label);

        return back()->with('flash.message', 'User deleted.');
    }

    public function updateSystemSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'values' => ['required', 'array'],
        ]);

        SystemSetting::setMany($validated['values'], Institution::current()->id);

        ActivityLog::record($request->user(), 'updated system defaults', 'System Settings');

        return back()->with('flash.message', 'System parameters saved successfully.');
    }

    public function markNotificationRead(Request $request, UserNotification $notification): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $notification->user_id === $user->id ||
            ($notification->user_id === null && ($notification->target_role === null || $notification->target_role === $user->role?->value)),
            403
        );

        $notification->forceFill(['read_at' => now()])->save();

        return back();
    }

    public function markAllNotificationsRead(Request $request): RedirectResponse
    {
        UserNotification::query()
            ->forUser($request->user())
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        return back()->with('flash.message', 'All notifications marked as read.');
    }
}
