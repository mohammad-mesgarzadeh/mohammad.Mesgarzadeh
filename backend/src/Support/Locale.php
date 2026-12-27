<?php

declare(strict_types=1);

namespace App\Support;

use App\Core\Request;

/**
 * Allowlisted application locale handling.
 *
 * English is always the default. Only an explicit locale supplied by the
 * client (X-Locale header or locale query parameter) is honoured; browser
 * language, Accept-Language, IP and geolocation are deliberately ignored.
 */
final class Locale
{
    public const DEFAULT = 'en';
    public const SUPPORTED = ['en', 'fa'];

    public static function normalize(mixed $value): string
    {
        return is_string($value) && in_array($value, self::SUPPORTED, true)
            ? $value
            : self::DEFAULT;
    }

    public static function resolve(Request $request): string
    {
        $header = $request->header('x-locale');
        if (is_string($header) && trim($header) !== '') {
            return self::normalize(strtolower(trim(explode(',', $header)[0] ?? '')));
        }
        $query = $request->query();
        if (isset($query['locale']) && is_string($query['locale'])) {
            return self::normalize(strtolower(trim($query['locale'])));
        }
        return self::DEFAULT;
    }

    public static function direction(string $locale): string
    {
        return $locale === 'fa' ? 'rtl' : 'ltr';
    }

    /**
     * @param array<string, mixed> $query
     */
    public static function resolveValue(mixed $value): string
    {
        return self::normalize(is_string($value) ? strtolower(trim($value)) : null);
    }
}
