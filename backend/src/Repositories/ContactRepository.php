<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class ContactRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{name: string, email: string, subject: string, service: string, budget: ?string, message: string} $data
     */
    public function create(array $data): int
    {
        $timestamp = gmdate('Y-m-d H:i:s');
        $statement = $this->pdo->prepare(
            'INSERT INTO contact_messages (name, email, subject, service, budget, message, status, created_at, updated_at)
             VALUES (:name, :email, :subject, :service, :budget, :message, :status, :created_at, :updated_at)',
        );

        $statement->bindValue(':name', $data['name'], PDO::PARAM_STR);
        $statement->bindValue(':email', $data['email'], PDO::PARAM_STR);
        $statement->bindValue(':subject', $data['subject'], PDO::PARAM_STR);
        $statement->bindValue(':service', $data['service'], PDO::PARAM_STR);
        $statement->bindValue(':budget', $data['budget'], $data['budget'] === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->bindValue(':message', $data['message'], PDO::PARAM_STR);
        $statement->bindValue(':status', 'new', PDO::PARAM_STR);
        $statement->bindValue(':created_at', $timestamp, PDO::PARAM_STR);
        $statement->bindValue(':updated_at', $timestamp, PDO::PARAM_STR);
        $statement->execute();

        return (int) $this->pdo->lastInsertId();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, email, subject, service, budget, message, status, created_at, updated_at
             FROM contact_messages WHERE id = :id LIMIT 1',
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();

        return $row === false ? null : $row;
    }
}
