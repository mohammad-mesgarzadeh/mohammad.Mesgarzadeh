<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Request;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class AdminDashboardApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testDashboardRequiresAuthentication(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $response = $app->handle(Request::create('GET', '/api/admin/dashboard'));
        $this->assertSame(401, $response->status());
        $this->assertSame('unauthenticated', $response->jsonData()['error']['code'] ?? null);
    }

    public function testEmptyDashboardReturnsZeroCountsAndEmptyStates(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $response = $app->handle(Request::create('GET', '/api/admin/dashboard'));
        $this->assertSame(200, $response->status());
        $data = $response->jsonData()['data'] ?? [];

        $this->assertSame(['total' => 0, 'new' => 0, 'read' => 0, 'archived' => 0], $data['counts'] ?? null);
        $this->assertSame([], $data['recentMessages'] ?? null);
        $this->assertArrayHasKey('latestInquiryAt', $data);
        $this->assertNull($data['latestInquiryAt']);
        foreach ($data['statusDistribution'] ?? [] as $entry) {
            $this->assertSame(0, $entry['count']);
            $this->assertEquals(0.0, (float) $entry['percentage']);
        }
    }

    public function testDashboardUsesRealDatabaseCountsAndRecentMessages(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        TestDatabase::insertMessage($pdo, ['status' => 'new', 'created_at' => '2026-01-01 10:00:00', 'subject' => 'Oldest']);
        TestDatabase::insertMessage($pdo, ['status' => 'read', 'created_at' => '2026-01-02 10:00:00', 'subject' => 'Second']);
        TestDatabase::insertMessage($pdo, ['status' => 'archived', 'created_at' => '2026-01-03 10:00:00', 'subject' => 'Third']);
        TestDatabase::insertMessage($pdo, ['status' => 'new', 'created_at' => '2026-01-04 10:00:00', 'subject' => 'Fourth']);
        TestDatabase::insertMessage($pdo, ['status' => 'read', 'created_at' => '2026-01-05 10:00:00', 'subject' => 'Fifth']);
        TestDatabase::insertMessage($pdo, ['status' => 'new', 'created_at' => '2026-01-06 10:00:00', 'subject' => 'Newest']);

        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $data = $app->handle(Request::create('GET', '/api/admin/dashboard'))->jsonData()['data'] ?? [];

        $this->assertSame(6, (int) $pdo->query('SELECT COUNT(*) FROM contact_messages')->fetchColumn());
        $this->assertSame(['total' => 6, 'new' => 3, 'read' => 2, 'archived' => 1], $data['counts'] ?? null);
        $this->assertCount(5, $data['recentMessages'] ?? []);
        $this->assertSame('Newest', $data['recentMessages'][0]['subject'] ?? null);
        $this->assertSame('Second', $data['recentMessages'][4]['subject'] ?? null);
        $this->assertSame('2026-01-06 10:00:00', $data['latestInquiryAt'] ?? null);

        $distribution = [];
        foreach ($data['statusDistribution'] ?? [] as $entry) {
            $distribution[$entry['status']] = $entry;
        }
        $this->assertSame(3, $distribution['new']['count']);
        $this->assertSame(50.0, (float) $distribution['new']['percentage']);
        $this->assertSame(33.3, (float) $distribution['read']['percentage']);
    }
}
