<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class ExperienceRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{search: ?string, status: ?string, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginateAdmin(array $filters): array
    {
        $conditions = [];
        $params = [];
        if ($filters['status'] !== null) {
            $conditions[] = 'status = :status';
            $params[':status'] = $filters['status'];
        }
        if ($filters['search'] !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']);
            $like = '%' . $escaped . '%';
            $conditions[] = "(position_title LIKE :s1 ESCAPE '!' OR organization LIKE :s2 ESCAPE '!' OR description LIKE :s3 ESCAPE '!')";
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $count = $this->pdo->prepare('SELECT COUNT(*) FROM experiences' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $order = match ($filters['sort']) {
            'start_asc' => 'start_date ASC, id ASC',
            'start_desc' => 'start_date DESC, id DESC',
            'order_asc' => 'display_order ASC, id ASC',
            'order_desc' => 'display_order DESC, id DESC',
            default => 'updated_at DESC, id DESC',
        };
        $statement = $this->pdo->prepare('SELECT * FROM experiences' . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset');
        foreach ($params as $name => $value) {
            $statement->bindValue($name, $value);
        }
        $statement->bindValue(':limit', $filters['perPage'], PDO::PARAM_INT);
        $statement->bindValue(':offset', max(0, ($filters['page'] - 1) * $filters['perPage']), PDO::PARAM_INT);
        $statement->execute();
        return ['items' => $statement->fetchAll(), 'total' => $total];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function published(): array
    {
        $statement = $this->pdo->query(
            "SELECT * FROM experiences WHERE status = 'published' ORDER BY is_current DESC, start_date DESC, display_order ASC, id DESC",
        );
        return $statement === false ? [] : $statement->fetchAll();
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare('SELECT * FROM experiences WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $this->pdo->prepare(
            'INSERT INTO experiences (position_title, organization, employment_type, location, description, start_date, end_date, is_current, technologies_json, display_order, status, created_at, updated_at)
             VALUES (:position_title, :organization, :employment_type, :location, :description, :start_date, :end_date, :is_current, :technologies_json, :display_order, :status, :created_at, :updated_at)',
        )->execute([
            ':position_title' => $data['position_title'],
            ':organization' => $data['organization'],
            ':employment_type' => $data['employment_type'],
            ':location' => $data['location'],
            ':description' => $data['description'],
            ':start_date' => $data['start_date'],
            ':end_date' => $data['end_date'],
            ':is_current' => $data['is_current'],
            ':technologies_json' => $data['technologies_json'],
            ':display_order' => $data['display_order'],
            ':status' => $data['status'],
            ':created_at' => $data['created_at'],
            ':updated_at' => $data['updated_at'],
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(int $id, array $data): void
    {
        $this->pdo->prepare(
            'UPDATE experiences SET position_title = :position_title, organization = :organization, employment_type = :employment_type,
                location = :location, description = :description, start_date = :start_date, end_date = :end_date,
                is_current = :is_current, technologies_json = :technologies_json, display_order = :display_order, updated_at = :updated_at WHERE id = :id',
        )->execute([
            ':position_title' => $data['position_title'],
            ':organization' => $data['organization'],
            ':employment_type' => $data['employment_type'],
            ':location' => $data['location'],
            ':description' => $data['description'],
            ':start_date' => $data['start_date'],
            ':end_date' => $data['end_date'],
            ':is_current' => $data['is_current'],
            ':technologies_json' => $data['technologies_json'],
            ':display_order' => $data['display_order'],
            ':updated_at' => $data['updated_at'],
            ':id' => $id,
        ]);
    }

    public function updateStatus(int $id, string $status): void
    {
        $this->pdo->prepare('UPDATE experiences SET status = :status, updated_at = :updated_at WHERE id = :id')
            ->execute([':status' => $status, ':updated_at' => gmdate('Y-m-d H:i:s'), ':id' => $id]);
    }

    public function delete(int $id): void
    {
        $this->pdo->prepare('DELETE FROM experiences WHERE id = :id')->execute([':id' => $id]);
    }

    /**
     * @return array{total: int, published: int, draft: int, archived: int}
     */
    public function statusCounts(): array
    {
        $counts = ['total' => 0, 'published' => 0, 'draft' => 0, 'archived' => 0];
        $statement = $this->pdo->query('SELECT status, COUNT(*) AS total FROM experiences GROUP BY status');
        if ($statement === false) {
            return $counts;
        }
        foreach ($statement->fetchAll() as $row) {
            $status = (string) $row['status'];
            if (isset($counts[$status])) {
                $counts[$status] = (int) $row['total'];
                $counts['total'] += (int) $row['total'];
            }
        }
        return $counts;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recentUpdates(int $limit): array
    {
        $statement = $this->pdo->prepare('SELECT id, position_title AS title, status, updated_at FROM experiences ORDER BY updated_at DESC, id DESC LIMIT :limit');
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $statement->fetchAll();
    }
}
