<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\SessionManager;
use App\Services\AdminAuthService;
use App\Support\ApiResponse;
use App\Support\JsonInput;

final class AdminAccountController
{
    public function __construct(
        private readonly AdminAuthService $auth,
        private readonly SessionManager $session,
    ) {
    }

    public function show(Request $request, string $requestId): Response
    {
        $admin = $this->auth->currentAdmin();
        if ($admin === null) {
            throw new HttpException(401, 'unauthenticated', 'Authentication is required.');
        }
        $startedAt = $this->session->startedAt();
        $lastActivity = $this->session->lastActivityAt();
        return ApiResponse::success([
            'admin' => $admin,
            'session' => [
                'startedAt' => $startedAt !== null ? gmdate('c', $startedAt) : null,
                'lastActivityAt' => $lastActivity !== null ? gmdate('c', $lastActivity) : null,
                'idleTimeoutSeconds' => $this->session->idleTimeout(),
                'absoluteLifetimeSeconds' => $this->session->absoluteLifetime(),
            ],
        ], $requestId);
    }

    public function changePassword(Request $request, string $requestId): Response
    {
        $adminId = $this->session->adminId();
        if ($adminId === null) {
            throw new HttpException(401, 'unauthenticated', 'Authentication is required.');
        }
        $payload = JsonInput::object($request);
        $current = isset($payload['currentPassword']) && is_string($payload['currentPassword']) ? $payload['currentPassword'] : '';
        $new = isset($payload['newPassword']) && is_string($payload['newPassword']) ? $payload['newPassword'] : '';
        $confirm = isset($payload['confirmPassword']) && is_string($payload['confirmPassword']) ? $payload['confirmPassword'] : '';
        $result = $this->auth->changePassword($adminId, $current, $new, $confirm, $requestId);
        return ApiResponse::success([
            'message' => $result['message'],
            'admin' => $this->auth->currentAdmin(),
        ], $requestId);
    }

    public function revokeSessions(Request $request, string $requestId): Response
    {
        $adminId = $this->session->adminId();
        if ($adminId === null) {
            throw new HttpException(401, 'unauthenticated', 'Authentication is required.');
        }
        $result = $this->auth->revokeOtherSessions($adminId, $requestId);
        return ApiResponse::success([
            'message' => $result['message'],
            'admin' => $this->auth->currentAdmin(),
        ], $requestId);
    }
}
