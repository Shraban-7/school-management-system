<?php

namespace App\Helpers;

class BangladeshPhone
{
    /**
     * Regex for canonical 11-digit Bangladesh mobile numbers (013-019).
     */
    public const LOCAL_REGEX = '/^01[3-9]\d{8}$/';

    /**
     * Regex matching local (01...), 8801..., or +8801... Bangladesh mobile numbers after separator stripping.
     */
    public const FLEXIBLE_REGEX = '/^(?:\+?88)?(01[3-9]\d{8})$/';

    /**
     * Normalize a Bangladesh mobile number into 11-digit local format (01XXXXXXXXX).
     */
    public static function normalize(?string $phone): ?string
    {
        if ($phone === null) {
            return null;
        }

        $cleaned = preg_replace('/[\s\-\(\)]+/', '', trim($phone)) ?? '';

        if ($cleaned === '') {
            return null;
        }

        if (preg_match(self::FLEXIBLE_REGEX, $cleaned, $matches) === 1) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Determine whether the value is a valid Bangladesh mobile number.
     */
    public static function isValid(?string $phone): bool
    {
        return self::normalize($phone) !== null;
    }

    /**
     * Return all common storage variants (01..., 8801..., +8801...) for database lookup.
     *
     * @return list<string>
     */
    public static function variants(string $phone): array
    {
        $normalized = self::normalize($phone);

        if ($normalized === null) {
            return [trim($phone)];
        }

        return array_values(array_unique([
            $normalized,
            '88'.$normalized,
            '+88'.$normalized,
            trim($phone),
        ]));
    }

    /**
     * Convert a Bangladesh mobile number to international format without '+' (8801XXXXXXXXX).
     */
    public static function toInternational(?string $phone): ?string
    {
        $normalized = self::normalize($phone);

        return $normalized !== null ? '88'.$normalized : null;
    }
}
