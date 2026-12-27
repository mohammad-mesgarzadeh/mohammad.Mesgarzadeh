<?php

declare(strict_types=1);

namespace App\Core;

final class SessionManager
{
    public function __construct(private readonly Config $config)
    {
    }

    public function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        if (session_status() === PHP_SESSION_DISABLED) {
            throw new \RuntimeException('Sessions are disabled on this server.');
        }

        $name = $this->config->get('SESSION_NAME', 'mm_admin_session') ?? 'mm_admin_session';
        if (preg_match('/^[A-Za-z0-9_]+$/', $name) === 1) {
            session_name($name);
        }

        $configuredSecure = $this->config->get('SESSION_COOKIE_SECURE');
        $secure = $configuredSecure === null
            ? $this->isHttpsRequest()
            : filter_var($configuredSecure, FILTER_VALIDATE_BOOL);

        session_set_cookie_params([
            'lifetime' => 0,
            'path' => $this->config->get('SESSION_COOKIE_PATH', '/') ?? '/',
            'domain' => '',
            'secure' => $secure,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);

        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string) $this->absoluteLifetime());

        session_start();
    }

    public function csrfToken(): string
    {
        $this->start();
        $token = $_SESSION['csrf_token'] ?? null;

        if (!is_string($token) || strlen($token) < 32) {
            return $this->rotateCsrfToken();
        }

        return $token;
    }

    public function rotateCsrfToken(): string
    {
        $this->start();
        $token = bin2hex(random_bytes(32));
        $_SESSION['csrf_token'] = $token;

        return $token;
    }

    public function validateCsrfToken(?string $token): bool
    {
        $this->start();
        $expected = $_SESSION['csrf_token'] ?? null;

        if (!is_string($expected) || $expected === '' || $token === null || $token === '') {
            return false;
        }

        return hash_equals($expected, $token);
    }

    public function establish(int $adminId, int $now, int $authVersion = 1): void
    {
        $this->start();
        session_regenerate_id(true);
        $_SESSION['admin_id'] = $adminId;
        $_SESSION['admin_started_at'] = $now;
        $_SESSION['admin_last_activity'] = $now;
        $_SESSION['admin_auth_version'] = $authVersion;
        $this->rotateCsrfToken();
    }

    public function clearAuthentication(): void
    {
        $this->start();
        unset($_SESSION['admin_id'], $_SESSION['admin_started_at'], $_SESSION['admin_last_activity'], $_SESSION['admin_auth_version']);
    }

    public function adminAuthVersion(): ?int
    {
        $this->start();
        $value = $_SESSION['admin_auth_version'] ?? null;
        return is_int($value) && $value > 0 ? $value : null;
    }

    public function syncAuthVersion(int $version): void
    {
        $this->start();
        $_SESSION['admin_auth_version'] = $version;
        session_regenerate_id(true);
        $this->rotateCsrfToken();
    }

    public function destroy(): void
    {
        $this->start();
        $_SESSION = [];
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id(true);
        }
    }

    public function adminId(): ?int
    {
        $this->start();
        $value = $_SESSION['admin_id'] ?? null;

        return is_int($value) && $value > 0 ? $value : null;
    }

    public function startedAt(): ?int
    {
        $this->start();
        $value = $_SESSION['admin_started_at'] ?? null;

        return is_int($value) ? $value : null;
    }

    public function lastActivityAt(): ?int
    {
        $this->start();
        $value = $_SESSION['admin_last_activity'] ?? null;

        return is_int($value) ? $value : null;
    }

    public function touch(int $now): void
    {
        $this->start();
        $_SESSION['admin_last_activity'] = $now;
    }

    public function idleTimeout(): int
    {
        return max(1, $this->config->int('SESSION_IDLE_TIMEOUT', 1800));
    }

    public function absoluteLifetime(): int
    {
        return max($this->idleTimeout(), $this->config->int('SESSION_ABSOLUTE_LIFETIME', 28800));
    }

    private function isHttpsRequest(): bool
    {
        $https = $_SERVER['HTTPS'] ?? '';
        return is_string($https) && $https !== '' && strtolower($https) !== 'off';
    }
}
