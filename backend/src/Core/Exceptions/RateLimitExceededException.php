<?php

declare(strict_types=1);

namespace App\Core\Exceptions;

use App\Core\HttpException;

final class RateLimitExceededException extends HttpException
{
    public function __construct(int $retryAfter)
    {
        $headers = [];
        if ($retryAfter > 0) {
            $headers['Retry-After'] = (string) $retryAfter;
        }

        parent::__construct(429, 'rate_limited', 'Too many requests. Please try again later.', $headers);
    }
}
