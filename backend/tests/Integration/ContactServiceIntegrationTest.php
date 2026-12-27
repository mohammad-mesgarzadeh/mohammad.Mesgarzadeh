<?php

declare(strict_types=1);

namespace Tests\Integration;

use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class ContactServiceIntegrationTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testContactValidationUsesActiveDatabaseServices(): void
    {
        $pdo = TestDatabase::pdo();
        $this->insertService($pdo, 'website-development', true);
        $this->insertService($pdo, 'content-strategy', true);
        $this->insertService($pdo, 'retired-service', false);
        $historyId = TestDatabase::insertMessage($pdo, ['service' => 'retired-service']);
        $app = TestDatabase::app($pdo);

        $active = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'website-development'])));
        $this->assertSame(201, $active->status(), $active->body());

        $newService = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'content-strategy'])));
        $this->assertSame(201, $newService->status(), $newService->body());

        $inactive = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'retired-service'])));
        $this->assertSame(422, $inactive->status());
        $this->assertArrayHasKey('service', $inactive->jsonData()['error']['fields'] ?? []);

        $arbitrary = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'made-up-service'])));
        $this->assertSame(422, $arbitrary->status());

        $this->assertSame(1, (int) $pdo->query('SELECT COUNT(*) FROM contact_messages WHERE id = ' . $historyId . " AND service = 'retired-service'")->fetchColumn());
        $this->assertSame(3, (int) $pdo->query('SELECT COUNT(*) FROM contact_messages')->fetchColumn());

        $pdo->exec("UPDATE services SET is_active = 0 WHERE id = 'content-strategy'");
        $deactivated = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'content-strategy'])));
        $this->assertSame(422, $deactivated->status());
    }

    private function insertService($pdo, string $id, bool $active): void
    {
        $now = gmdate('Y-m-d H:i:s');
        $pdo->prepare(
            'INSERT INTO services (id, number, title, summary, detailed_description, icon, deliverables_json, related_project_slugs_json, display_order, is_active, is_imported, created_at, updated_at)
             VALUES (:id, :number, :title, :summary, NULL, NULL, :deliverables, :related, 0, :active, 0, :created_at, :updated_at)',
        )->execute([
            ':id' => $id,
            ':number' => '01',
            ':title' => ucfirst(str_replace('-', ' ', $id)),
            ':summary' => 'Service summary',
            ':deliverables' => '[]',
            ':related' => '[]',
            ':active' => $active ? 1 : 0,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);
    }
}
