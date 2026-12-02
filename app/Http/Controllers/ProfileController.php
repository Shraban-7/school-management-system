<?php

namespace App\Http\Controllers;

use App\Helpers\BangladeshPhone;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Profile/Edit', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role->value,
                'role_title' => $user->role->title(),
                'created_at' => $user->created_at?->toDateString(),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => [
                'required',
                'string',
                'max:32',
                Rule::unique('users', 'phone')->ignore($user->id),
                function (string $attribute, mixed $value, \Closure $fail) use ($user): void {
                    $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim((string) $value)) ?? '';
                    if (! BangladeshPhone::isValid($cleaned)) {
                        $fail('Please enter a valid Bangladesh mobile number (013-019XXXXXXXX or +8801XXXXXXXXX).');

                        return;
                    }

                    $exists = User::query()
                        ->where('id', '!=', $user->id)
                        ->whereIn('phone', BangladeshPhone::variants($cleaned))
                        ->exists();

                    if ($exists) {
                        $fail('The phone number has already been taken.');
                    }
                },
            ],
        ]);

        $validated['phone'] = preg_replace('/[\s\-\(\)]+/', '', trim((string) $validated['phone'])) ?? $validated['phone'];

        $user->forceFill($validated)->save();

        return back()->with('flash.message', 'Profile updated.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $request->user()->forceFill([
            'password' => $validated['password'],
        ])->save();

        return back()->with('flash.message', 'Password changed.');
    }
}
