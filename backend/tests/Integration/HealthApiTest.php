<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Database;
use App\Core\Request;
use App\Support\Logger;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class HealthApiTest extends TestCase
{
    public function testHealthEndpointReportsDatabaseStatus(): void
    {
        $pdo = TestDatabase::pdo();
        $response = TestDatabase::app($pdo)->handle(Request::create('GET', '/api/health'));

        $this->assertSame(200, $response->status());
        $json = $response->jsonData();
        $this->assertTrue($json['success'] ?? null);
        $this->assertSame('ok', $json['data']['status'] ?? null);
        $this->assertSame('ok', $json['data']['database'] ?? null);
        $this->assertNotEmpty($json['meta']['requestId'] ?? null);
        $this->assertNotEmpty($response->header('X-Request-Id'));
    }

    public function testHealthEndpointReturnsSafeServiceUnavailableWhenDatabaseFails(): void
    {
        $database = $this->createMock(Database::class);
        $database->method('ping')->willReturn(false);
        $app = new Application(TestDatabase::config(), new Logger(null), $database);

        $response = $app->handle(Request::create('GET', '/api/health'));

        $this->assertSame(503, $response->status());
        $json = $response->jsonData();
        $this->assertFalse($json['success'] ?? null);
        $this->assertSame('service_unavailable', $json['error']['code'] ?? null);
        $this->assertStringNotContainsString('PDO', $response->body());
    }

    public function testUnknownRoutesAndWrongMethodsReturnJsonErrors(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $missing = $app->handle(Request::create('GET', '/api/unknown'));
        $this->assertSame(404, $missing->status());
        $this->assertSame('not_found', $missing->jsonData()['error']['code'] ?? null);

        $wrongMethod = $app->handle(Request::create('POST', '/api/health'));
        $this->assertSame(405, $wrongMethod->status());
        $this->assertSame('method_not_allowed', $wrongMethod->jsonData()['error']['code'] ?? null);
        $this->assertSame('GET', $wrongMethod->header('Allow'));
    }
}
