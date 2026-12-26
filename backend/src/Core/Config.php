<?php

declare(strict_types=1);

namespace App\Core;

use App\Support\Env;

final class Config
{
    /**
     * @param array<string, mixed> $values
     */
    public function __construct(
        private readonly array $values = [],
        private readonly string $basePath = '',
    ) {
    }

    public static function fromEnvironment(string $basePath): self
    {
        Env::load($basePath . '/.env');

        return new self([
            'CORS_ALLOWED_ORIGINS' => Env::get('CORS_ALLOWED_ORIGINS', ''),
            'DB_HOST' => Env::get('DB_HOST', '127.0.0.1'),
            'DB_PORT' => Env::get('DB_PORT', '3306'),
            'DB_DATABASE' => Env::get('DB_DATABASE', Env::get('DB_NAME', '')),
            'DB_USERNAME' => Env::get('DB_USERNAME', Env::get('DB_USER', '')),
            'DB_PASSWORD' => Env::get('DB_PASSWORD', ''),
            'DB_CHARSET' => Env::get('DB_CHARSET', 'utf8mb4'),
            'MAX_REQUEST_BYTES' => Env::get('MAX_REQUEST_BYTES', '65536'),
            'RATE_LIMIT_MAX_ATTEMPTS' => Env::get('RATE_LIMIT_MAX_ATTEMPTS', '5'),
            'RATE_LIMIT_WINDOW_SECONDS' => Env::get('RATE_LIMIT_WINDOW_SECONDS', '3600'),
            'LOG_PATH' => Env::get('LOG_PATH', 'storage/logs/app.log'),
        ], rtrim($basePath, '/\\'));
    }

    public function get(string $key, ?string $default = null): ?string
    {
        if (!array_key_exists($key, $this->values) || $this->values[$key] === null) {
            return $default;
        }

        $value = (string) $this->values[$key];
        return $value === '' ? $default : $value;
    }

    public function int(string $key, int $default): int
    {
        $value = $this->get($key);
        if ($value === null || !is_numeric($value)) {
            return $default;
        }

        return (int) $value;
    }

    public function bool(string $key, bool $default = false): bool
    {
        $value = $this->get($key);
        if ($value === null) {
            return $default;
        }

        $parsed = filter_var($value, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);
        return $parsed ?? $default;
    }

    /**
     * @return list<string>
     */
    public function list(string $key): array
    {
        $value = $this->get($key, '');
        if ($value === null || $value === '') {
            return [];
        }

        $items = array_map(static fn (string $item): string => trim($item), explode(',', $value));
        return array_values(array_filter($items, static fn (string $item): bool => $item !== ''));
    }

    public function basePath(): string
    {
        return $this->basePath;
    }

    public function path(string $path): string
    {
        if ($path === '') {
            return $this->basePath;
        }
        if (str_starts_with($path, '/') || str_starts_with($path, '\\') || preg_match('/^[A-Za-z]:[\\\\\\/]/', $path) === 1) {
            return $path;
        }

        return $this->basePath . '/' . ltrim($path, '/\\');
    }

    /**
     * @return array<string, mixed>
     */
    public function all(): array
    {
        return $this->values;
    }
}
