<?php

declare(strict_types=1);

namespace App\Support;

final class ValidationRules
{
    public static function isValidSlug(string $slug): bool
    {
        if ($slug === '' || mb_strlen($slug, 'UTF-8') > 200) {
            return false;
        }
        return preg_match('/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u', $slug) === 1;
    }

    public static function isHttpUrl(string $url, int $maxLength = 2048): bool
    {
        if ($url === '' || strlen($url) > $maxLength || preg_match('/[\x00-\x20\x7F]/', $url) === 1) {
            return false;
        }
        $parts = parse_url($url);
        if (!is_array($parts) || !isset($parts['scheme'], $parts['host'])) {
            return false;
        }
        if (!in_array(strtolower((string) $parts['scheme']), ['http', 'https'], true)) {
            return false;
        }
        return filter_var($url, FILTER_VALIDATE_URL) !== false;
    }

    public static function isMediaPath(string $path): bool
    {
        return preg_match('#^/media/[a-f0-9]{32}/(?:thumb|medium|large)$#', $path) === 1
            || preg_match('#^media/[a-f0-9]{32}/(?:thumb|medium|large)\.webp$#', $path) === 1;
    }

    public static function isSafeAssetReference(?string $value, int $maxLength = 2048): bool
    {
        if ($value === null || $value === '') {
            return true;
        }
        $value = trim($value);
        if ($value === '' || strlen($value) > $maxLength || str_contains($value, '..') || preg_match('/[\x00-\x20\x7F]/', $value) === 1) {
            return false;
        }
        if (self::isHttpUrl($value, $maxLength) || self::isMediaPath($value)) {
            return true;
        }
        return preg_match('#^(?:portfolio|skills)/[A-Za-z0-9._-]+(?:/[A-Za-z0-9._-]+)*$#', $value) === 1
            || preg_match('#^/media/[a-f0-9]{32}/(?:thumb|medium|large)$#', $value) === 1;
    }

    public static function isLinkUrl(string $url, int $maxLength = 2048): bool
    {
        if (self::isHttpUrl($url, $maxLength)) {
            return true;
        }
        if (strlen($url) > $maxLength || preg_match('/[\x00-\x20\x7F]/', $url) === 1) {
            return false;
        }
        return preg_match('/^mailto:[^\s@]+@[^\s@]+(?:\?[^\s]*)?$/i', $url) === 1;
    }
}
