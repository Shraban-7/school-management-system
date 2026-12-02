<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $rawPhone = (string) $this->input('phone', '');
        $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim($rawPhone)) ?? $rawPhone;

        $this->merge([
            'phone' => $cleaned,
        ]);
    }

    public function rules(): array
    {
        return [
            'phone' => ['required', 'string', 'regex:/^\+?[0-9]{8,15}$/'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'The phone number must be 8-15 digits, optionally prefixed with +.',
        ];
    }
}
