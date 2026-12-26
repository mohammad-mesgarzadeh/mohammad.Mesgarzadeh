<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Request;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class AdminMessagesApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testMessageEndpointsRequireAuthentication(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);
        $id = TestDatabase::insertMessage($pdo);

        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/messages'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/messages/' . $id))->status());
        $this->assertSame(
            401,
            $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/messages/' . $id . '/status', ['status' => 'read']))->status(),
        );
    }

    public function testListSupportsPaginationAndStableOrdering(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        for ($i = 1; $i <= 25; $i++) {
            TestDatabase::insertMessage($pdo, [
                'name' => 'Sender ' . $i,
                'email' => 'sender' . $i . '@example.test',
                'subject' => 'Subject ' . $i,
                'created_at' => sprintf('2026-02-%02d 10:00:00', $i),
                'updated_at' => sprintf('2026-02-%02d 10:00:00', $i),
            ]);
        }

        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $page1 = $app->handle(Request::create('GET', '/api/admin/messages'));
        $this->assertSame(200, $page1->status());
        $data = $page1->jsonData()['data'] ?? [];
        $this->assertCount(20, $data['messages'] ?? []);
        $this->assertSame(25, $data['pagination']['total'] ?? null);
        $this->assertSame(20, $data['pagination']['perPage'] ?? null);
        $this->assertSame(2, $data['pagination']['totalPages'] ?? null);
        $this->assertTrue($data['pagination']['hasNextPage'] ?? false);
        $this->assertFalse($data['pagination']['hasPreviousPage'] ?? true);
        $this->assertSame('Subject 25', $data['messages'][0]['subject'] ?? null);
        $this->assertSame('Subject 6', $data['messages'][19]['subject'] ?? null);
        $this->assertArrayNotHasKey('message', $data['messages'][0] ?? []);

        $page2 = $app->handle(Request::create('GET', '/api/admin/messages', [], ['page' => '2']));
        $data2 = $page2->jsonData()['data'] ?? [];
        $this->assertCount(5, $data2['messages'] ?? []);
        $this->assertSame('Subject 5', $data2['messages'][0]['subject'] ?? null);
        $this->assertSame('Subject 1', $data2['messages'][4]['subject'] ?? null);
        $this->assertFalse($data2['pagination']['hasNextPage'] ?? true);
        $this->assertTrue($data2['pagination']['hasPreviousPage'] ?? false);

        $custom = $app->handle(Request::create('GET', '/api/admin/messages', [], ['page' => '1', 'perPage' => '50']));
        $this->assertCount(25, $custom->jsonData()['data']['messages'] ?? []);
    }

    public function testInvalidQueryParametersReturn422(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $page = $app->handle(Request::create('GET', '/api/admin/messages', [], ['page' => '0']));
        $this->assertSame(422, $page->status());
        $this->assertArrayHasKey('page', $page->jsonData()['error']['fields'] ?? []);

        $perPage = $app->handle(Request::create('GET', '/api/admin/messages', [], ['perPage' => '51']));
        $this->assertSame(422, $perPage->status());
        $this->assertArrayHasKey('perPage', $perPage->jsonData()['error']['fields'] ?? []);

        $nonNumeric = $app->handle(Request::create('GET', '/api/admin/messages', [], ['page' => 'abc']));
        $this->assertSame(422, $nonNumeric->status());

        $status = $app->handle(Request::create('GET', '/api/admin/messages', [], ['status' => 'deleted']));
        $this->assertSame(422, $status->status());
        $this->assertArrayHasKey('status', $status->jsonData()['error']['fields'] ?? []);

        $longQ = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => str_repeat('a', 101)]));
        $this->assertSame(422, $longQ->status());
        $this->assertArrayHasKey('q', $longQ->jsonData()['error']['fields'] ?? []);
    }

    public function testStatusFilterAndSearchUsePreparedQueries(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        TestDatabase::insertMessage($pdo, ['name' => 'Ada Lovelace', 'email' => 'ada@example.test', 'subject' => 'Website build', 'status' => 'new']);
        TestDatabase::insertMessage($pdo, ['name' => 'Grace Hopper', 'email' => 'grace@example.test', 'subject' => 'Dashboard work', 'status' => 'read']);
        TestDatabase::insertMessage($pdo, ['name' => 'Linus Torvalds', 'email' => 'linus@example.test', 'subject' => 'Archive me', 'status' => 'archived']);
        TestDatabase::insertMessage($pdo, ['name' => 'Wildcard % User', 'email' => 'wild@example.test', 'subject' => 'Percent test', 'message' => 'Contains 100% literal percent', 'status' => 'new']);

        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $filtered = $app->handle(Request::create('GET', '/api/admin/messages', [], ['status' => 'read']));
        $this->assertSame(1, $filtered->jsonData()['data']['pagination']['total'] ?? null);
        $this->assertSame('Grace Hopper', $filtered->jsonData()['data']['messages'][0]['name'] ?? null);

        $searchEmail = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => 'grace@example']));
        $this->assertSame(1, $searchEmail->jsonData()['data']['pagination']['total'] ?? null);

        $searchSubject = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => 'Dashboard work']));
        $this->assertSame(1, $searchSubject->jsonData()['data']['pagination']['total'] ?? null);

        $searchMessage = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => 'literal percent']));
        $this->assertSame(1, $searchMessage->jsonData()['data']['pagination']['total'] ?? null);

        $wildcard = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => '100%']));
        $this->assertSame(1, $wildcard->jsonData()['data']['pagination']['total'] ?? null);

        $literalPercent = $app->handle(Request::create('GET', '/api/admin/messages', [], ['q' => '%']));
        $this->assertSame(1, $literalPercent->jsonData()['data']['pagination']['total'] ?? null);
    }

    public function testMessageDetailReturnsFullContentAndMissingIdReturns404(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $id = TestDatabase::insertMessage($pdo, ['subject' => 'Detail check', 'budget' => 'Around $2,000', 'message' => "Line one\nLine two", 'status' => 'read']);

        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $detail = $app->handle(Request::create('GET', '/api/admin/messages/' . $id));
        $this->assertSame(200, $detail->status());
        $message = $detail->jsonData()['data']['message'] ?? [];
        $this->assertSame('Detail check', $message['subject'] ?? null);
        $this->assertSame('Around $2,000', $message['budget'] ?? null);
        $this->assertSame("Line one\nLine two", $message['message'] ?? null);
        $this->assertSame('read', $message['status'] ?? null);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/admin/messages/99999'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/api/admin/messages/not-a-number'))->status());
    }

    public function testStatusUpdatesPersistAndRequireValidStatusAndCsrf(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $id = TestDatabase::insertMessage($pdo, ['status' => 'new']);
        $app = TestDatabase::app($pdo);

        $login = TestDatabase::loginAdmin($app);
        $csrf = (string) ($login['data']['csrfToken'] ?? '');

        $missingCsrf = $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/messages/' . $id . '/status', ['status' => 'read']));
        $this->assertSame(403, $missingCsrf->status());
        $this->assertSame('csrf_invalid', $missingCsrf->jsonData()['error']['code'] ?? null);

        $invalidStatus = $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/' . $id . '/status',
            ['status' => 'deleted'],
            '127.0.0.1',
            ['X-CSRF-Token' => $csrf],
        ));
        $this->assertSame(422, $invalidStatus->status());
        $this->assertArrayHasKey('status', $invalidStatus->jsonData()['error']['fields'] ?? []);

        $markRead = $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/' . $id . '/status',
            ['status' => 'read'],
            '127.0.0.1',
            ['X-CSRF-Token' => $csrf],
        ));
        $this->assertSame(200, $markRead->status());
        $this->assertSame('read', $markRead->jsonData()['data']['message']['status'] ?? null);
        $this->assertSame('read', $pdo->query('SELECT status FROM contact_messages WHERE id = ' . $id)->fetchColumn());

        $archive = $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/' . $id . '/status',
            ['status' => 'archived'],
            '127.0.0.1',
            ['X-CSRF-Token' => $csrf],
        ));
        $this->assertSame(200, $archive->status());
        $this->assertSame('archived', $archive->jsonData()['data']['message']['status'] ?? null);

        $missing = $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/99999/status',
            ['status' => 'read'],
            '127.0.0.1',
            ['X-CSRF-Token' => $csrf],
        ));
        $this->assertSame(404, $missing->status());
    }

    public function testArchivingDoesNotDeleteRecords(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $id = TestDatabase::insertMessage($pdo);
        $app = TestDatabase::app($pdo);
        $login = TestDatabase::loginAdmin($app);
        $csrf = (string) ($login['data']['csrfToken'] ?? '');

        $app->handle(TestDatabase::jsonRequest(
            'PATCH',
            '/api/admin/messages/' . $id . '/status',
            ['status' => 'archived'],
            '127.0.0.1',
            ['X-CSRF-Token' => $csrf],
        ));

        $this->assertSame(1, TestDatabase::countRows($pdo));
        $this->assertSame('archived', $pdo->query('SELECT status FROM contact_messages WHERE id = ' . $id)->fetchColumn());
    }
}
