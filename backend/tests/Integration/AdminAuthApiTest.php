<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Request;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class AdminAuthApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testValidLoginCreatesAuthenticatedSessionAndReturnsPublicAdmin(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $csrf = TestDatabase::csrfToken($app);
        $sessionBefore = session_id();
        $response = TestDatabase::loginRequest($app, $admin['email'], $admin['password'], $csrf);

        $this->assertSame(200, $response->status());
        $json = $response->jsonData();
        $this->assertTrue($json['success'] ?? null);
        $this->assertSame((int) $admin['id'], $json['data']['admin']['id'] ?? null);
        $this->assertSame($admin['email'], $json['data']['admin']['email'] ?? null);
        $this->assertSame('admin', $json['data']['admin']['role'] ?? null);
        $this->assertArrayNotHasKey('password_hash', $json['data']['admin'] ?? []);
        $this->assertIsString($json['data']['csrfToken'] ?? null);
        $this->assertNotSame($sessionBefore, session_id(), 'Session ID must be regenerated after login.');

        $me = $app->handle(Request::create('GET', '/api/auth/me'));
        $this->assertSame(200, $me->status());
        $this->assertSame($admin['email'], $me->jsonData()['data']['admin']['email'] ?? null);

        $row = $pdo->query('SELECT last_login_at FROM administrators')->fetch();
        $this->assertIsArray($row);
        $this->assertNotNull($row['last_login_at']);
    }

    public function testInvalidPasswordAndUnknownAccountReturnTheSameGenericError(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $csrf = TestDatabase::csrfToken($app);
        $wrongPassword = TestDatabase::loginRequest($app, $admin['email'], 'WrongPassword123!', $csrf);
        $this->assertSame(401, $wrongPassword->status());
        $this->assertSame('invalid_credentials', $wrongPassword->jsonData()['error']['code'] ?? null);

        $csrf2 = TestDatabase::csrfToken($app);
        $unknown = TestDatabase::loginRequest($app, 'nobody@example.test', 'WrongPassword123!', $csrf2);
        $this->assertSame(401, $unknown->status());
        $this->assertSame(
            $wrongPassword->jsonData()['error']['message'] ?? 'a',
            $unknown->jsonData()['error']['message'] ?? 'b',
        );

        $me = $app->handle(Request::create('GET', '/api/auth/me'));
        $this->assertSame(401, $me->status());
    }

    public function testInactiveAdministratorCannotLogin(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo, ['email' => 'inactive@example.test', 'is_active' => 0]);
        $app = TestDatabase::app($pdo);

        $csrf = TestDatabase::csrfToken($app);
        $response = TestDatabase::loginRequest($app, 'inactive@example.test', 'CorrectHorseBatteryStaple!', $csrf);

        $this->assertSame(401, $response->status());
        $this->assertSame('invalid_credentials', $response->jsonData()['error']['code'] ?? null);
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());
    }

    public function testLoginRequiresCsrfToken(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $missing = $app->handle(TestDatabase::jsonRequest('POST', '/api/auth/login', [
            'email' => $admin['email'],
            'password' => $admin['password'],
        ]));
        $this->assertSame(403, $missing->status());
        $this->assertSame('csrf_invalid', $missing->jsonData()['error']['code'] ?? null);

        $invalid = TestDatabase::loginRequest($app, $admin['email'], $admin['password'], 'not-a-real-token');
        $this->assertSame(403, $invalid->status());
        $this->assertSame('csrf_invalid', $invalid->jsonData()['error']['code'] ?? null);
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());
    }

    public function testLogoutInvalidatesSession(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $login = TestDatabase::loginAdmin($app);
        $this->assertTrue($login['success'] ?? false);
        $csrf = (string) ($login['data']['csrfToken'] ?? '');

        $logout = $app->handle(TestDatabase::jsonRequest('POST', '/api/auth/logout', [], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(200, $logout->status());
        $this->assertTrue($logout->jsonData()['data']['loggedOut'] ?? null);
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());
    }

    public function testLoginRateLimitingReturns429WithRetryAfter(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo, ['ADMIN_LOGIN_MAX_ATTEMPTS' => '3', 'ADMIN_LOGIN_WINDOW_SECONDS' => '900']);

        for ($attempt = 0; $attempt < 3; $attempt++) {
            $csrf = TestDatabase::csrfToken($app);
            $response = TestDatabase::loginRequest($app, $admin['email'], 'WrongPassword123!', $csrf);
            $this->assertSame(401, $response->status());
        }

        $csrf = TestDatabase::csrfToken($app);
        $blocked = TestDatabase::loginRequest($app, $admin['email'], $admin['password'], $csrf);
        $this->assertSame(429, $blocked->status());
        $this->assertSame('rate_limited', $blocked->jsonData()['error']['code'] ?? null);
        $retryAfter = $blocked->header('Retry-After');
        $this->assertNotNull($retryAfter);
        $this->assertTrue(ctype_digit($retryAfter));
        $this->assertGreaterThanOrEqual(1, (int) $retryAfter);
    }

    public function testLoginRateLimitAlsoTracksNormalizedAccountAcrossIps(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo, ['ADMIN_LOGIN_MAX_ATTEMPTS' => '2', 'ADMIN_LOGIN_WINDOW_SECONDS' => '900']);

        for ($attempt = 0; $attempt < 2; $attempt++) {
            $csrf = TestDatabase::csrfToken($app);
            $response = TestDatabase::loginRequest($app, strtoupper($admin['email']), 'WrongPassword123!', $csrf, '10.0.0.' . $attempt);
            $this->assertSame(401, $response->status());
        }

        $csrf = TestDatabase::csrfToken($app);
        $blocked = TestDatabase::loginRequest($app, $admin['email'], $admin['password'], $csrf, '10.0.0.99');
        $this->assertSame(429, $blocked->status());
    }

    public function testInactivityTimeoutExpiresSession(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo, ['SESSION_IDLE_TIMEOUT' => '60']);
        TestDatabase::loginAdmin($app);

        $_SESSION['admin_last_activity'] = time() - 61;
        $me = $app->handle(Request::create('GET', '/api/auth/me'));

        $this->assertSame(401, $me->status());
        $this->assertNotSet($_SESSION, 'admin_id');
    }

    public function testAbsoluteLifetimeExpiresSession(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo, ['SESSION_IDLE_TIMEOUT' => '3600', 'SESSION_ABSOLUTE_LIFETIME' => '3600']);
        TestDatabase::loginAdmin($app);

        $_SESSION['admin_started_at'] = time() - 3601;
        $me = $app->handle(Request::create('GET', '/api/auth/me'));

        $this->assertSame(401, $me->status());
    }

    public function testPasswordHashIsRehashedAfterLoginWhenNeeded(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $lowCostHash = password_hash($admin['password'], PASSWORD_BCRYPT, ['cost' => 4]);
        $pdo->prepare('UPDATE administrators SET password_hash = :hash WHERE id = :id')
            ->execute([':hash' => $lowCostHash, ':id' => $admin['id']]);

        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $newHash = (string) $pdo->query('SELECT password_hash FROM administrators')->fetchColumn();
        $this->assertNotSame($lowCostHash, $newHash);
        $this->assertTrue(password_verify($admin['password'], $newHash));
    }

    private function assertNotSet(array $array, string $key): void
    {
        $this->assertArrayNotHasKey($key, $array);
    }
}
