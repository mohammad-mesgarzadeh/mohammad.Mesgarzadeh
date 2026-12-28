<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Request;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class AdminSecurityApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testCorsUsesExactOriginAndAllowsCredentials(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $blocked = $app->handle(Request::create('GET', '/api/health', ['Origin' => 'http://evil.example']));
        $this->assertSame(403, $blocked->status());
        $this->assertSame('origin_not_allowed', $blocked->jsonData()['error']['code'] ?? null);

        $allowed = $app->handle(Request::create('GET', '/api/health', ['Origin' => 'http://localhost:4000']));
        $this->assertSame(200, $allowed->status());
        $this->assertSame('http://localhost:4000', $allowed->header('Access-Control-Allow-Origin'));
        $this->assertSame('true', $allowed->header('Access-Control-Allow-Credentials'));
        $this->assertStringContainsString('PATCH', (string) $allowed->header('Access-Control-Allow-Methods'));
        $this->assertStringContainsString('X-CSRF-Token', (string) $allowed->header('Access-Control-Allow-Headers'));

        $preflight = $app->handle(Request::create('OPTIONS', '/api/admin/messages/1/status', [
            'Origin' => 'http://localhost:4000',
            'Access-Control-Request-Method' => 'PATCH',
            'Access-Control-Request-Headers' => 'Content-Type, X-CSRF-Token',
        ]));
        $this->assertSame(204, $preflight->status());
        $this->assertSame('true', $preflight->header('Access-Control-Allow-Credentials'));
    }

    public function testCsrfTokenIsBoundToSessionAndRotatedOnLogin(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $first = TestDatabase::csrfToken($app);
        $second = TestDatabase::csrfToken($app);
        $this->assertSame($first, $second);
        $this->assertGreaterThanOrEqual(64, strlen($first));

        $login = TestDatabase::loginAdmin($app);
        $rotated = (string) ($login['data']['csrfToken'] ?? '');
        $this->assertNotSame($first, $rotated);

        $oldToken = $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/1/status',
            ['status' => 'read'],
            '127.0.0.1',
            ['X-CSRF-Token' => $first],
        ));
        $this->assertSame(403, $oldToken->status());
    }

    public function testAdminResponsesDoNotLeakSecrets(): void
    {
        $pdo = TestDatabase::pdo();
        $admin = TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $csrf = TestDatabase::csrfToken($app);
        $login = TestDatabase::loginRequest($app, $admin['email'], $admin['password'], $csrf);
        $body = $login->body();
        $this->assertStringNotContainsString('password_hash', $body);
        $this->assertStringNotContainsString($admin['password'], $body);
        $this->assertStringNotContainsString((string) session_id(), $body);

        $me = $app->handle(Request::create('GET', '/api/auth/me'));
        $this->assertStringNotContainsString('password_hash', $me->body());
        $this->assertStringNotContainsString('csrf_token', $me->body());
    }

    public function testMalformedLoginAndMessageRequestsReturnSafeErrors(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $malformed = $app->handle(Request::create(
            'POST',
            '/api/auth/login',
            ['Content-Type' => 'application/json', 'X-CSRF-Token' => TestDatabase::csrfToken($app)],
            [],
            '{"email":',
        ));
        $this->assertSame(400, $malformed->status());
        $json = $malformed->jsonData();
        $this->assertSame('invalid_json', $json['error']['code'] ?? null);
        $this->assertArrayNotHasKey('trace', $json);
        $this->assertArrayNotHasKey('file', $json);

        TestDatabase::insertMessage($pdo);
        $login = TestDatabase::loginAdmin($app);
        $csrf = (string) ($login['data']['csrfToken'] ?? '');
        $malformedPatch = $app->handle(Request::create(
            'PATCH',
            '/api/admin/messages/1/status',
            ['Content-Type' => 'application/json', 'X-CSRF-Token' => $csrf],
            [],
            '[]',
        ));
        $this->assertSame(400, $malformedPatch->status());
        $this->assertSame('invalid_payload', $malformedPatch->jsonData()['error']['code'] ?? null);
    }

    public function testPublicContactResponsesDoNotExposeAdminData(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        TestDatabase::insertMessage($pdo, ['email' => 'private@example.test', 'message' => 'Private inquiry body']);
        $app = TestDatabase::app($pdo);

        $contact = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload()));
        $this->assertSame(201, $contact->status());
        $this->assertStringNotContainsString('private@example.test', $contact->body());
        $this->assertStringNotContainsString('Private inquiry body', $contact->body());

        $admin = $app->handle(Request::create('GET', '/api/admin/messages'));
        $this->assertSame(401, $admin->status());
        $this->assertStringNotContainsString('private@example.test', $admin->body());

        $contactGet = $app->handle(Request::create('GET', '/api/contact'));
        $this->assertSame(405, $contactGet->status());
    }
}
