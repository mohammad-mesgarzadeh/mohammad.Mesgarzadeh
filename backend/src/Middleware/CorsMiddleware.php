<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Config;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;

final class CorsMiddleware
{
    /** @var list<string> */
    private array $allowedOrigins;

    public function __construct(Config $config)
    {
        $this->allowedOrigins = [];
        foreach ($config->list('CORS_ALLOWED_ORIGINS') as $origin) {
            $normalized = $this->normalizeOrigin($origin);
            if ($normalized !== null) {
                $this->allowedOrigins[] = $normalized;
            }
        }
    }

    public function assertOriginAllowed(Request $request): void
    {
        $origin = $request->origin();
        if ($origin === null || trim($origin) === '') {
            return;
        }

        if (!$this->isAllowed($request, trim($origin))) {
            throw new HttpException(403, 'origin_not_allowed', 'This origin is not allowed to access the API.');
        }
    }

    public function apply(Request $request, Response $response): Response
    {
        $origin = $request->origin();
        if ($origin === null || trim($origin) === '') {
            return $response;
        }

        $normalized = $this->normalizeOrigin($origin);
        if ($normalized === null || !$this->isAllowed($request, $normalized)) {
            return $response;
        }

        return $response->withHeaders([
            'Access-Control-Allow-Origin' => $normalized,
            'Access-Control-Allow-Credentials' => 'true',
            'Access-Control-Allow-Methods' => 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type, Accept, X-CSRF-Token, X-Locale',
            'Access-Control-Max-Age' => '600',
            'Vary' => 'Origin, X-Locale',
        ]);
    }

    private function isAllowed(Request $request, string $origin): bool
    {
        $normalizedOrigin = $this->normalizeOrigin($origin);
        if ($normalizedOrigin === null) {
            return false;
        }
        if (in_array($normalizedOrigin, $this->allowedOrigins, true)) {
            return true;
        }

        $host = $request->header('host');
        if ($host === null || trim($host) === '') {
            return false;
        }

        $parts = parse_url($normalizedOrigin);
        if (!is_array($parts) || !isset($parts['host']) || !is_string($parts['host'])) {
            return false;
        }

        $originAuthority = strtolower($parts['host']) . (isset($parts['port']) ? ':' . $parts['port'] : '');
        return hash_equals(strtolower(trim($host)), $originAuthority);
    }

    private function normalizeOrigin(string $origin): ?string
    {
        $origin = trim($origin);
        if ($origin === '') {
            return null;
        }
        $origin = rtrim($origin, '/');
        if (preg_match('/^https?:\/\/[^\/?#@\s]+\z/i', $origin) !== 1) {
            return null;
        }

        $parts = parse_url($origin);
        if (!is_array($parts)) {
            return null;
        }
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));
        if (($scheme !== 'http' && $scheme !== 'https') || $host === '') {
            return null;
        }

        $port = isset($parts['port']) ? (int) $parts['port'] : null;
        if (($scheme === 'http' && $port === 80) || ($scheme === 'https' && $port === 443)) {
            $port = null;
        }

        return $scheme . '://' . $host . ($port !== null ? ':' . $port : '');
    }
}
