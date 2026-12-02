<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SystemSetting extends Model
{
    protected $guarded = ['*'];

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Default school system settings with metadata for Settings UI.
     *
     * @return list<array<string, mixed>>
     */
    public static function definitions(): array
    {
        return [
            [
                'key' => 'app_name',
                'label' => 'Application Name',
                'group' => 'general',
                'type' => 'text',
                'default' => 'SMS App',
            ],
            [
                'key' => 'default_locale',
                'label' => 'Default Language (en / bn)',
                'group' => 'general',
                'type' => 'text',
                'default' => 'en',
            ],
            [
                'key' => 'weekly_off_days',
                'label' => 'Weekly Off Days',
                'group' => 'academic',
                'type' => 'text',
                'default' => 'friday,saturday',
            ],
            [
                'key' => 'pass_mark_mode',
                'label' => 'Board Exam Pass Mode (component_wise / total)',
                'group' => 'academic',
                'type' => 'text',
                'default' => 'component_wise',
            ],
            [
                'key' => 'require_fee_clearance_for_admit',
                'label' => 'Warn/Check Fee Clearance on Admit Card',
                'group' => 'examination',
                'type' => 'boolean',
                'default' => '0',
            ],
            [
                'key' => 'allow_registration',
                'label' => 'Allow Self Registration',
                'group' => 'access',
                'type' => 'boolean',
                'default' => '0',
            ],
        ];
    }

    public static function getValue(string $key, mixed $default = null, ?int $institutionId = null): mixed
    {
        $institutionId ??= Institution::current()->id;

        $row = self::query()
            ->where('institution_id', $institutionId)
            ->where('key', $key)
            ->first();

        if (! $row) {
            return $default;
        }

        if ($row->type === 'boolean') {
            return filter_var($row->value, FILTER_VALIDATE_BOOLEAN);
        }

        return $row->value;
    }

    /**
     * Return grouped key-value setting definitions merged with persisted DB values.
     *
     * @return list<array<string, mixed>>
     */
    public static function allGrouped(?int $institutionId = null): array
    {
        $institutionId ??= Institution::current()->id;

        $saved = self::query()
            ->where('institution_id', $institutionId)
            ->pluck('value', 'key');

        $groupTitles = [
            'general' => 'General',
            'academic' => 'Academic & Bangladesh Calendar',
            'examination' => 'Examination & Admit Cards',
            'access' => 'Access Control',
        ];

        $grouped = [];
        foreach (self::definitions() as $def) {
            $groupKey = $def['group'];
            if (! isset($grouped[$groupKey])) {
                $grouped[$groupKey] = [
                    'title' => $groupTitles[$groupKey] ?? ucfirst($groupKey),
                    'fields' => [],
                ];
            }

            $rawValue = $saved->has($def['key']) ? $saved->get($def['key']) : $def['default'];
            $value = $def['type'] === 'boolean'
                ? filter_var($rawValue, FILTER_VALIDATE_BOOLEAN)
                : (string) ($rawValue ?? '');

            $grouped[$groupKey]['fields'][] = [
                'key' => $def['key'],
                'label' => $def['label'],
                'value' => $value,
                'type' => $def['type'],
            ];
        }

        return array_values($grouped);
    }

    public static function setMany(array $values, ?int $institutionId = null): void
    {
        $institutionId ??= Institution::current()->id;
        $defs = collect(self::definitions())->keyBy('key');

        foreach ($values as $key => $value) {
            if (! $defs->has($key)) {
                continue;
            }

            $def = $defs->get($key);
            $storedValue = $def['type'] === 'boolean'
                ? (filter_var($value, FILTER_VALIDATE_BOOLEAN) ? '1' : '0')
                : (string) ($value ?? '');

            $setting = self::query()->where([
                'institution_id' => $institutionId,
                'key' => $key,
            ])->first() ?? new self;

            $setting->forceFill([
                'institution_id' => $institutionId,
                'key' => $key,
                'value' => $storedValue,
                'group' => $def['group'],
                'type' => $def['type'],
            ])->save();
        }
    }
}
