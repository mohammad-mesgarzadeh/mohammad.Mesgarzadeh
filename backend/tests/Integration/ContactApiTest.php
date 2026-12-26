<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Database;
use App\Core\Request;
use App\Support\Logger;
use PDOException;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class ContactApiTest extends TestCase
{
    public function testValidInquiryIsPersisted(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);
        $response = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload()));

        $this->assertSame(201, $response->status());
        $json = $response->jsonData();
        $this->assertTrue($json['success'] ?? null);
        $this->assertSame('received', $json['data']['status'] ?? null);
        $this->assertSame('new', $json['data']['inquiry']['status'] ?? null);
        $this->assertGreaterThan(0, $json['data']['inquiry']['id'] ?? 0);
        $this->assertSame(1, TestDatabase::countRows($pdo));

        $row = $pdo->query('SELECT * FROM contact_messages')->fetch();
        $this->assertIsArray($row);
        $this->assertSame('Ada Lovelace', $row['name']);
        $this->assertSame('ada@example.com', $row['email']);
        $this->assertSame('New portfolio website', $row['subject']);
        $this->assertSame('website-development', $row['service']);
        $this->assertSame('Flexible', $row['budget']);
        $this->assertSame('new', $row['status']);
    }

    public function testMissingRequiredFieldsReturn422AndNoRecord(): void
    {
        $pdo = TestDatabase::pdo();
        $response = TestDatabase::app($pdo)->handle(TestDatabase::jsonRequest('POST', '/api/contact', []));

        $this->assertSame(422, $response->status());
        $fields = $response->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('name', $fields);
        $this->assertArrayHasKey('email', $fields);
        $this->assertArrayHasKey('subject', $fields);
        $this->assertArrayHasKey('service', $fields);
        $this->assertArrayHasKey('message', $fields);
        $this->assertSame(0, TestDatabase::countRows($pdo));
    }

    public function testInvalidEmailServiceAndOversizedMessageAreRejected(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $email = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['email' => 'invalid'])));
        $this->assertSame(422, $email->status());
        $this->assertArrayHasKey('email', $email->jsonData()['error']['fields'] ?? []);

        $service = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'unknown'])));
        $this->assertSame(422, $service->status());
        $this->assertArrayHasKey('service', $service->jsonData()['error']['fields'] ?? []);

        $message = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['message' => str_repeat('a', 5001)])));
        $this->assertSame(422, $message->status());
        $this->assertArrayHasKey('message', $message->jsonData()['error']['fields'] ?? []);

        $this->assertSame(0, TestDatabase::countRows($pdo));
    }

    public function testHoneypotSubmissionIsAcceptedWithoutPersisting(): void
    {
        $pdo = TestDatabase::pdo();
        $payload = TestDatabase::validPayload(['website' => 'https://spam.example']);
        $response = TestDatabase::app($pdo)->handle(TestDatabase::jsonRequest('POST', '/api/contact', $payload));

        $this->assertSame(201, $response->status());
        $this->assertTrue($response->jsonData()['success'] ?? null);
        $this->assertArrayNotHasKey('inquiry', $response->jsonData()['data'] ?? []);
        $this->assertSame(0, TestDatabase::countRows($pdo));
    }

    public function testMalformedPayloadsReturn400(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $invalidJson = $app->handle(Request::create(
            'POST',
            '/api/contact',
            ['Content-Type' => 'application/json'],
            [],
            '{"name":',
            '127.0.0.1',
        ));
        $this->assertSame(400, $invalidJson->status());
        $this->assertSame('invalid_json', $invalidJson->jsonData()['error']['code'] ?? null);

        $arrayBody = $app->handle(Request::create(
            'POST',
            '/api/contact',
            ['Content-Type' => 'application/json'],
            [],
            '["not","an","object"]',
            '127.0.0.1',
        ));
        $this->assertSame(400, $arrayBody->status());
        $this->assertSame('invalid_payload', $arrayBody->jsonData()['error']['code'] ?? null);

        $wrongType = $app->handle(Request::create(
            'POST',
            '/api/contact',
            ['Content-Type' => 'text/plain'],
            [],
            '{}',
            '127.0.0.1',
        ));
        $this->assertSame(400, $wrongType->status());
        $this->assertSame('invalid_content_type', $wrongType->jsonData()['error']['code'] ?? null);
    }

    public function testUnexpectedFieldsReturn422(): void
    {
        $pdo = TestDatabase::pdo();
        $payload = TestDatabase::validPayload(['admin' => true]);
        $response = TestDatabase::app($pdo)->handle(TestDatabase::jsonRequest('POST', '/api/contact', $payload));

        $this->assertSame(422, $response->status());
        $this->assertArrayHasKey('_form', $response->jsonData()['error']['fields'] ?? []);
        $this->assertSame(0, TestDatabase::countRows($pdo));
    }

    public function testOversizedRequestBodyReturns413(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo, ['MAX_REQUEST_BYTES' => '128']);
        $response = $app->handle(Request::create(
            'POST',
            '/api/contact',
            [
                'Content-Type' => 'application/json',
                'Origin' => 'http://localhost:5173',
                'Host' => 'localhost:8080',
            ],
            [],
            str_repeat('x', 129),
            '127.0.0.1',
        ));

        $this->assertSame(413, $response->status());
        $this->assertSame('payload_too_large', $response->jsonData()['error']['code'] ?? null);
        $this->assertSame('http://localhost:5173', $response->header('Access-Control-Allow-Origin'));
    }

    public function testRateLimitReturns429WithRetryAfter(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo, ['RATE_LIMIT_MAX_ATTEMPTS' => '2', 'RATE_LIMIT_WINDOW_SECONDS' => '3600']);

        $first = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '192.0.2.10'));
        $second = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '192.0.2.10'));
        $third = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '192.0.2.10'));

        $this->assertSame(201, $first->status());
        $this->assertSame(201, $second->status());
        $this->assertSame(429, $third->status());
        $this->assertSame('rate_limited', $third->jsonData()['error']['code'] ?? null);
        $this->assertNotNull($third->header('Retry-After'));
        $this->assertSame(2, TestDatabase::countRows($pdo));

        $otherIp = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '192.0.2.11'));
        $this->assertSame(201, $otherIp->status());
    }

    public function testCorsAllowsConfiguredOriginAndRejectsOthers(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $allowed = $app->handle(Request::create(
            'OPTIONS',
            '/api/contact',
            [
                'Origin' => 'http://localhost:5173',
                'Access-Control-Request-Method' => 'POST',
                'Host' => 'localhost:8080',
            ],
        ));
        $this->assertSame(204, $allowed->status());
        $this->assertSame('http://localhost:5173', $allowed->header('Access-Control-Allow-Origin'));
        $this->assertStringContainsString('POST', (string) $allowed->header('Access-Control-Allow-Methods'));

        $rejected = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '127.0.0.1', [
            'Origin' => 'https://evil.example',
        ]));
        $this->assertSame(403, $rejected->status());
        $this->assertSame('origin_not_allowed', $rejected->jsonData()['error']['code'] ?? null);
        $this->assertNull($rejected->header('Access-Control-Allow-Origin'));

        $malformed = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '127.0.0.1', [
            'Origin' => 'https://evil.example@localhost:8080',
            'Host' => 'localhost:8080',
        ]));
        $this->assertSame(403, $malformed->status());
        $this->assertSame('origin_not_allowed', $malformed->jsonData()['error']['code'] ?? null);
        $this->assertNull($malformed->header('Access-Control-Allow-Origin'));

        $sameHost = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(), '127.0.0.1', [
            'Origin' => 'http://localhost:8080',
            'Host' => 'localhost:8080',
        ]));
        $this->assertSame(201, $sameHost->status());
        $this->assertSame('http://localhost:8080', $sameHost->header('Access-Control-Allow-Origin'));
    }

    public function testUnexpectedDatabaseFailureReturnsSafe500(): void
    {
        $database = $this->createMock(Database::class);
        $database->method('connection')->willThrowException(new PDOException('SQLSTATE[HY000] secret database credentials and query'));
        $app = new Application(TestDatabase::config(), new Logger(null), $database);

        $response = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload()));

        $this->assertSame(500, $response->status());
        $json = $response->jsonData();
        $this->assertFalse($json['success'] ?? null);
        $this->assertSame('server_error', $json['error']['code'] ?? null);
        $this->assertStringNotContainsString('SQLSTATE', $response->body());
        $this->assertStringNotContainsString('secret', $response->body());
        $this->assertStringNotContainsString('PDOException', $response->body());
        $this->assertArrayNotHasKey('trace', $json);
    }
}
