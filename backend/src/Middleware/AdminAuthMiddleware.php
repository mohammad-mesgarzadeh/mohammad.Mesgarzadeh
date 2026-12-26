<?php

declare(strict_types=1);

namespace App\Middleware;

use App\Core\HttpException;
use App\Core\Request;
use App\Services\AdminAuthService;

final class AdminAuthMiddleware
{
    public function __construct(private readonly AdminAuthService $auth)
    {
    }

    /**
     * @return array<string, mixed>
     */
    public function handle(Request $request): array
    {
        $admin = $this->auth->currentAdmin();
        if ($admin === null) {
            throw new HttpException(401, 'unauthenticated', 'Authentication is required.');
        }

        return $admin;
    }
}
