<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommunicationSetting extends Model
{
    protected $guarded = [];

    protected $table = 'communication_settings';

    protected $hidden = ['sms_api_key', 'mail_password'];

    protected $casts = [
        'mail_port' => 'integer',
        'sms_enabled' => 'boolean',
        'email_enabled' => 'boolean',
    ];

    /**
     * Return a redacted settings payload safe for frontend Inertia props.
     *
     * @return array<string, mixed>
     */
    public function toSafeArray(): array
    {
        return [
            'id' => $this->id,
            'institution_id' => $this->institution_id,
            'sms_provider' => $this->sms_provider,
            'sms_api_key' => '',
            'has_sms_api_key' => filled($this->sms_api_key),
            'sms_sender_id' => $this->sms_sender_id,
            'sms_api_url' => $this->sms_api_url,
            'sms_enabled' => (bool) $this->sms_enabled,
            'mail_mailer' => $this->mail_mailer,
            'mail_host' => $this->mail_host,
            'mail_port' => (int) $this->mail_port,
            'mail_username' => $this->mail_username,
            'mail_password' => '',
            'has_mail_password' => filled($this->mail_password),
            'mail_encryption' => $this->mail_encryption,
            'mail_from_address' => $this->mail_from_address,
            'mail_from_name' => $this->mail_from_name,
            'email_enabled' => (bool) $this->email_enabled,
        ];
    }

    /**
     * Verify an external SMS gateway URL uses HTTP/HTTPS and does not target private/loopback/metadata hosts.
     */
    public static function isSafeExternalUrl(?string $url): bool
    {
        if (! $url || ! filter_var($url, FILTER_VALIDATE_URL)) {
            return false;
        }

        $parts = parse_url($url);
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));

        if (! in_array($scheme, ['http', 'https'], true) || $host === '') {
            return false;
        }

        if (
            $host === 'localhost' ||
            str_ends_with($host, '.localhost') ||
            str_ends_with($host, '.local') ||
            str_ends_with($host, '.internal')
        ) {
            return false;
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false;
        }

        if (! app()->runningUnitTests()) {
            $resolved = @gethostbynamel($host);
            if (is_array($resolved)) {
                foreach ($resolved as $ip) {
                    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                        return false;
                    }
                }
            }
        }

        return true;
    }

    public function institution(): BelongsTo
    {
        return $this->belongsTo(Institution::class);
    }

    /**
     * Retrieve the singleton or default settings row.
     */
    public static function current(): self
    {
        $setting = static::query()->first();

        if ($setting === null) {
            $institution = Institution::query()->first();
            $setting = static::forceCreate([
                'institution_id' => $institution?->id,
                'sms_provider' => 'generic_http',
                'sms_sender_id' => 'SMS-APP',
                'sms_api_url' => 'https://api.sms-provider.com/send',
                'sms_enabled' => true,
                'mail_mailer' => config('mail.default', 'smtp'),
                'mail_host' => config('mail.mailers.smtp.host', 'smtp.mailgun.org'),
                'mail_port' => (int) config('mail.mailers.smtp.port', 587),
                'mail_username' => config('mail.mailers.smtp.username', ''),
                'mail_encryption' => config('mail.mailers.smtp.encryption', 'tls'),
                'mail_from_address' => config('mail.from.address', 'noreply@school.edu.bd'),
                'mail_from_name' => config('mail.from.name', 'School Management System'),
                'email_enabled' => true,
            ]);
        }

        return $setting;
    }
}
