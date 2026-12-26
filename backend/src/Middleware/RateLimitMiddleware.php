<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Exceptions\RateLimitExceededException;
use App\Core\Request;
use App\Services\RateLimiter;

final class RateLimitMiddleware
{
    public function __construct(
        private readonly RateLimiter $limiter,
        private readonly string $scope = 'contact',
    ) {
    }

    public function handle(Request $request): void
    {
        $result = $this->limiter->consume($request->clientIp() . '|' . $this->scope);
        if (!$result->allowed) {
            throw new RateLimitExceededException($result->retryAfter);
        }
    }
}
