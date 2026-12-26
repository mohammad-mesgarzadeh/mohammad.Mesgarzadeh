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

    /**
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginate(?string $status, ?string $search, int $page, int $perPage): array
    {
        $conditions = [];
        $params = [];

        if ($status !== null) {
            $conditions[] = 'status = :status';
            $params[':status'] = $status;
        }

        if ($search !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search);
            $like = '%' . $escaped . '%';
            $conditions[] = "(name LIKE :search1 ESCAPE '!' OR email LIKE :search2 ESCAPE '!'"
                . " OR subject LIKE :search3 ESCAPE '!' OR message LIKE :search4 ESCAPE '!')";
            $params[':search1'] = $like;
            $params[':search2'] = $like;
            $params[':search3'] = $like;
            $params[':search4'] = $like;
        }

        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);

        $countStatement = $this->pdo->prepare('SELECT COUNT(*) FROM contact_messages' . $where);
        $countStatement->execute($params);
        $total = (int) $countStatement->fetchColumn();

        $listStatement = $this->pdo->prepare(
            'SELECT id, name, email, subject, service, status, created_at
             FROM contact_messages' . $where . '
             ORDER BY created_at DESC, id DESC
             LIMIT :limit OFFSET :offset',
        );
        foreach ($params as $name => $value) {
            $listStatement->bindValue($name, $value, PDO::PARAM_STR);
        }
        $listStatement->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $listStatement->bindValue(':offset', max(0, ($page - 1) * $perPage), PDO::PARAM_INT);
        $listStatement->execute();

        return [
            'items' => $listStatement->fetchAll(),
            'total' => $total,
        ];
    }

    /**
     * @return array{new: int, read: int, archived: int}
     */
    public function statusCounts(): array
    {
        $counts = ['new' => 0, 'read' => 0, 'archived' => 0];
        $statement = $this->pdo->query('SELECT status, COUNT(*) AS total FROM contact_messages GROUP BY status');
        if ($statement === false) {
            return $counts;
        }

        foreach ($statement->fetchAll() as $row) {
            $status = (string) ($row['status'] ?? '');
            if (array_key_exists($status, $counts)) {
                $counts[$status] = (int) $row['total'];
            }
        }

        return $counts;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recent(int $limit): array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, email, subject, service, status, created_at
             FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT :limit',
        );
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();

        return $statement->fetchAll();
    }

    public function latestCreatedAt(): ?string
    {
        $statement = $this->pdo->query('SELECT MAX(created_at) FROM contact_messages');
        if ($statement === false) {
            return null;
        }

        $value = $statement->fetchColumn();
        return is_string($value) && $value !== '' ? $value : null;
    }

    public function updateStatus(int $id, string $status): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE contact_messages SET status = :status, updated_at = :updated_at WHERE id = :id',
        );
        $statement->execute([
            ':status' => $status,
            ':updated_at' => gmdate('Y-m-d H:i:s'),
            ':id' => $id,
        ]);
    }
}
