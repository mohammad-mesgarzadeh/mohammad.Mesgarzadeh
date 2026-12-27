<?php

declare(strict_types=1);

namespace App\Support;

use RuntimeException;

final class FrontendExportPaths
{
    public static function frontendRoot(string $backendRoot): string
    {
        $configured = Env::get('FRONTEND_ROOT');
        $candidate = is_string($configured) && trim($configured) !== ''
            ? trim($configured)
            : dirname($backendRoot) . '/frontend';
        $resolved = realpath($candidate);
        if ($resolved === false || !is_dir($resolved)) {
            throw new RuntimeException('Frontend root directory was not found. Set FRONTEND_ROOT.');
        }
        return rtrim($resolved, '/\\');
    }

    public static function generatedDir(string $backendRoot): string
    {
        return self::ensureWithin(self::frontendRoot($backendRoot), self::frontendRoot($backendRoot) . '/src/data/generated');
    }

    public static function publicDir(string $backendRoot): string
    {
        return self::ensureWithin(self::frontendRoot($backendRoot), self::frontendRoot($backendRoot) . '/public');
    }

    public static function ensureWithin(string $frontendRoot, string $path): string
    {
        $root = rtrim((string) realpath($frontendRoot), '/\\');
        if ($root === '') {
            throw new RuntimeException('Frontend root is invalid.');
        }
        $normalized = $path;
        if (!str_starts_with($normalized, '/') && preg_match('/^[A-Za-z]:[\\\/]/', $normalized) !== 1) {
            $normalized = $root . '/' . ltrim($normalized, '/\\');
        }
        $parent = realpath(dirname($normalized));
        if ($parent === false) {
            throw new RuntimeException('Export destination directory does not exist.');
        }
        $absolute = rtrim($parent, '/\\') . DIRECTORY_SEPARATOR . basename($normalized);
        if ($absolute !== $root && !str_starts_with($absolute, $root . DIRECTORY_SEPARATOR)) {
            throw new RuntimeException('Export destination must stay inside the frontend directory.');
        }
        return $absolute;
    }
}
