<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\RateLimiter;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class RateLimiterTest extends TestCase
{
    public function testConsumesAttemptsAndResetsAfterWindow(): void
    {
        $pdo = TestDatabase::pdo();
        $limiter = new RateLimiter($pdo, 2, 60);

        $first = $limiter->consume('127.0.0.1|contact', 1000);
        $second = $limiter->consume('127.0.0.1|contact', 1010);
        $limited = $limiter->consume('127.0.0.1|contact', 1020);

        $this->assertTrue($first->allowed);
        $this->assertSame(1, $first->remaining);
        $this->assertTrue($second->allowed);
        $this->assertSame(0, $second->remaining);
        $this->assertFalse($limited->allowed);
        $this->assertSame(40, $limited->retryAfter);

        $row = $pdo->query('SELECT rate_key, attempts FROM rate_limit_buckets')->fetch();
        $this->assertIsArray($row);
        $this->assertSame(64, strlen((string) $row['rate_key']));
        $this->assertNotSame('127.0.0.1|contact', $row['rate_key']);
        $this->assertSame(2, (int) $row['attempts']);

        $afterWindow = $limiter->consume('127.0.0.1|contact', 1060);
        $this->assertTrue($afterWindow->allowed);
        $this->assertSame(1, $afterWindow->remaining);
    }

    public function testKeysAreIsolated(): void
    {
        $pdo = TestDatabase::pdo();
        $limiter = new RateLimiter($pdo, 1, 60);

        $this->assertTrue($limiter->consume('127.0.0.1|contact', 1000)->allowed);
        $this->assertFalse($limiter->consume('127.0.0.1|contact', 1000)->allowed);
        $this->assertTrue($limiter->consume('127.0.0.2|contact', 1000)->allowed);
    }

    public function testExpiredBucketsAreCleanedUpWithoutStoringRawClientIp(): void
    {
        $pdo = TestDatabase::pdo();
        $limiter = new RateLimiter($pdo, 1, 60);

        $this->assertTrue($limiter->consume('192.0.2.50|contact', 1000)->allowed);

        $row = $pdo->query('SELECT rate_key, window_started_at, attempts FROM rate_limit_buckets')->fetch();
        $this->assertIsArray($row);
        $this->assertSame(hash('sha256', '192.0.2.50|contact'), $row['rate_key']);
        $this->assertStringNotContainsString('192.0.2.50', (string) $row['rate_key']);
        $this->assertSame(1000, (int) $row['window_started_at']);
        $this->assertSame(1, (int) $row['attempts']);

        $this->assertTrue($limiter->consume('192.0.2.51|contact', 1061)->allowed);

        $rows = $pdo->query('SELECT rate_key FROM rate_limit_buckets')->fetchAll();
        $this->assertCount(1, $rows);
        $this->assertSame(hash('sha256', '192.0.2.51|contact'), $rows[0]['rate_key'] ?? null);
    }
}
