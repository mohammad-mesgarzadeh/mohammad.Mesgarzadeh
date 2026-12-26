<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Repositories\ContactRepository;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class ContactRepositoryTest extends TestCase
{
    public function testCreatesAndFindsInquiry(): void
    {
        $pdo = TestDatabase::pdo();
        $repository = new ContactRepository($pdo);

        $id = $repository->create([
            'name' => 'Ada Lovelace',
            'email' => 'ada@example.com',
            'subject' => 'New website',
            'service' => 'website-development',
            'budget' => null,
            'message' => 'This is a sufficiently long inquiry message.',
        ]);

        $this->assertGreaterThan(0, $id);
        $row = $repository->findById($id);
        $this->assertIsArray($row);
        $this->assertSame('Ada Lovelace', $row['name']);
        $this->assertSame('new', $row['status']);
        $this->assertNull($row['budget']);
        $this->assertNotEmpty($row['created_at']);
        $this->assertNotEmpty($row['updated_at']);
        $this->assertNull($repository->findById(999999));
    }
}
