<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\SessionManager;

final class CsrfMiddleware
{
    private const STATE_CHANGING_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'];

    public function __construct(private readonly SessionManager $session)
    {
    }

    public function handle(Request $request): void
    {
        if (!in_array($request->method(), self::STATE_CHANGING_METHODS, true)) {
            return;
        }

        $token = $request->header('x-csrf-token');
        if (!$this->session->validateCsrfToken($token)) {
            throw new HttpException(403, 'csrf_invalid', 'Invalid or missing CSRF token.');
        }
    }
}
