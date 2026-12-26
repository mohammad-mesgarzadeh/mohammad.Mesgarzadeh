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
        $this->allowedOrigins = array_values(array_map(
            static fn (string $origin): string => rtrim(trim($origin), '/'),
            $config->list('CORS_ALLOWED_ORIGINS'),
        ));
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

        $origin = rtrim(trim($origin), '/');
        if (!$this->isAllowed($request, $origin)) {
            return $response;
        }

        return $response->withHeaders([
            'Access-Control-Allow-Origin' => $origin,
            'Vary' => 'Origin',
            'Access-Control-Allow-Methods' => 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type, Accept',
            'Access-Control-Max-Age' => '600',
        ]);
    }

    private function isAllowed(Request $request, string $origin): bool
    {
        $normalizedOrigin = rtrim(trim($origin), '/');
        if (in_array($normalizedOrigin, $this->allowedOrigins, true)) {
            return true;
        }

        $host = $request->header('host');
        if ($host === null || $host === '') {
            return false;
        }

        $originHost = parse_url($normalizedOrigin, PHP_URL_HOST);
        $originPort = parse_url($normalizedOrigin, PHP_URL_PORT);
        if (!is_string($originHost) || $originHost === '') {
            return false;
        }

        $originAuthority = strtolower($originHost . ($originPort !== null ? ':' . $originPort : ''));
        return hash_equals(strtolower($host), $originAuthority);
    }
}
