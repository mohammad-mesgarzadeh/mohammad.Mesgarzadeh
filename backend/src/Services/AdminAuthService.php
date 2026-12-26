<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Exceptions\RateLimitExceededException;
use App\Core\HttpException;
use App\Core\SessionManager;
use App\Repositories\AdminRepository;
use App\Support\Logger;

final class AdminAuthService
{
    private const DUMMY_PASSWORD_HASH = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

    public function __construct(
        private readonly SessionManager $session,
        private readonly AdminRepository $repository,
        private readonly RateLimiter $rateLimiter,
        private readonly ?Logger $logger = null,
    ) {
    }

    /**
     * @return array{admin: array<string, mixed>, csrfToken: string}
     */
    public function login(string $email, string $password, string $clientIp, string $requestId): array
    {
        $normalizedEmail = strtolower(trim($email));

        $ipLimit = $this->rateLimiter->consume('admin_login_ip|' . $clientIp);
        if (!$ipLimit->allowed) {
            throw new RateLimitExceededException($ipLimit->retryAfter);
        }
        $accountLimit = $this->rateLimiter->consume('admin_login_account|' . $normalizedEmail);
        if (!$accountLimit->allowed) {
            throw new RateLimitExceededException($accountLimit->retryAfter);
        }

        $admin = $this->repository->findByEmail($normalizedEmail);
        $hash = $admin !== null ? (string) $admin['password_hash'] : self::DUMMY_PASSWORD_HASH;
        $passwordValid = password_verify($password, $hash);

        if ($admin === null || !$passwordValid || (int) $admin['is_active'] !== 1) {
            $this->logger?->warning('admin_login_failed', ['requestId' => $requestId]);
            throw new HttpException(401, 'invalid_credentials', 'The email address or password is incorrect.');
        }

        $now = gmdate('Y-m-d H:i:s');
        if (password_needs_rehash((string) $admin['password_hash'], PASSWORD_DEFAULT)) {
            $this->repository->updatePasswordHash((int) $admin['id'], password_hash($password, PASSWORD_DEFAULT), $now);
        }
        $this->repository->updateLastLogin((int) $admin['id'], $now);
        $this->session->establish((int) $admin['id'], time());

        $this->logger?->info('admin_login_succeeded', [
            'requestId' => $requestId,
            'adminId' => (int) $admin['id'],
        ]);

        $admin['last_login_at'] = $now;

        return [
            'admin' => $this->publicAdmin($admin),
            'csrfToken' => $this->session->csrfToken(),
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function currentAdmin(): ?array
    {
        $this->session->start();
        $adminId = $this->session->adminId();
        if ($adminId === null) {
            return null;
        }

        $now = time();
        $startedAt = $this->session->startedAt();
        $lastActivity = $this->session->lastActivityAt();
        $expired = $startedAt === null
            || $lastActivity === null
            || ($now - $lastActivity) > $this->session->idleTimeout()
            || ($now - $startedAt) > $this->session->absoluteLifetime();

        if ($expired) {
            $this->session->clearAuthentication();
            return null;
        }

        $admin = $this->repository->findById($adminId);
        if ($admin === null || (int) $admin['is_active'] !== 1) {
            $this->session->clearAuthentication();
            return null;
        }

        $this->session->touch($now);

        return $this->publicAdmin($admin);
    }

    public function logout(): void
    {
        $this->session->destroy();
    }

    public function csrfToken(): string
    {
        return $this->session->csrfToken();
    }

    /**
     * @param array<string, mixed> $admin
     * @return array<string, mixed>
     */
    public function publicAdmin(array $admin): array
    {
        return [
            'id' => (int) $admin['id'],
            'name' => (string) $admin['name'],
            'email' => (string) $admin['email'],
            'role' => (string) $admin['role'],
            'lastLoginAt' => $admin['last_login_at'] ?? null,
            'createdAt' => (string) $admin['created_at'],
        ];
    }
}
