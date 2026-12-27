<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class ServiceRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{search: ?string, active: ?bool, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginateAdmin(array $filters): array
    {
        $conditions = [];
        $params = [];
        if ($filters['active'] !== null) {
            $conditions[] = 'is_active = :active';
            $params[':active'] = $filters['active'] ? 1 : 0;
        }
        if ($filters['search'] !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']);
            $like = '%' . $escaped . '%';
            $conditions[] = "(id LIKE :s1 ESCAPE '!' OR title LIKE :s2 ESCAPE '!' OR summary LIKE :s3 ESCAPE '!')";
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $count = $this->pdo->prepare('SELECT COUNT(*) FROM services' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $order = match ($filters['sort']) {
            'order_asc' => 'display_order ASC, id ASC',
            'order_desc' => 'display_order DESC, id DESC',
            'title_asc' => 'title ASC, id ASC',
            'updated_asc' => 'updated_at ASC, id ASC',
            default => 'updated_at DESC, id DESC',
        };
        $statement = $this->pdo->prepare('SELECT * FROM services' . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset');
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
    public function active(): array
    {
        $statement = $this->pdo->query('SELECT * FROM services WHERE is_active = 1 ORDER BY display_order ASC, id ASC');
        return $statement === false ? [] : $statement->fetchAll();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(string $id): ?array
    {
        $statement = $this->pdo->prepare('SELECT * FROM services WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function exists(string $id): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM services WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        return $statement->fetchColumn() !== false;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): void
    {
        $this->pdo->prepare(
            'INSERT INTO services (id, number, title, summary, detailed_description, icon, deliverables_json, related_project_slugs_json, display_order, is_active, is_imported, created_at, updated_at)
             VALUES (:id, :number, :title, :summary, :detailed_description, :icon, :deliverables_json, :related_json, :display_order, :is_active, :is_imported, :created_at, :updated_at)',
        )->execute([
            ':id' => $data['id'],
            ':number' => $data['number'],
            ':title' => $data['title'],
            ':summary' => $data['summary'],
            ':detailed_description' => $data['detailed_description'],
            ':icon' => $data['icon'],
            ':deliverables_json' => $data['deliverables_json'],
            ':related_json' => $data['related_json'],
            ':display_order' => $data['display_order'],
            ':is_active' => $data['is_active'],
            ':is_imported' => $data['is_imported'],
            ':created_at' => $data['created_at'],
            ':updated_at' => $data['updated_at'],
        ]);
    }

    /**
     * @param array<string, mixed> $data
     */
    public function update(string $id, array $data): void
    {
        $this->pdo->prepare(
            'UPDATE services SET number = :number, title = :title, summary = :summary, detailed_description = :detailed_description,
                icon = :icon, deliverables_json = :deliverables_json, related_project_slugs_json = :related_json,
                display_order = :display_order, is_active = :is_active, updated_at = :updated_at WHERE id = :id',
        )->execute([
            ':number' => $data['number'],
            ':title' => $data['title'],
            ':summary' => $data['summary'],
            ':detailed_description' => $data['detailed_description'],
            ':icon' => $data['icon'],
            ':deliverables_json' => $data['deliverables_json'],
            ':related_json' => $data['related_json'],
            ':display_order' => $data['display_order'],
            ':is_active' => $data['is_active'],
            ':updated_at' => $data['updated_at'],
            ':id' => $id,
        ]);
    }

    public function updateActive(string $id, bool $active): void
    {
        $this->pdo->prepare('UPDATE services SET is_active = :active, updated_at = :updated_at WHERE id = :id')
            ->execute([':active' => $active ? 1 : 0, ':updated_at' => gmdate('Y-m-d H:i:s'), ':id' => $id]);
    }

    public function contactUsageCount(string $id): int
    {
        $statement = $this->pdo->prepare('SELECT COUNT(*) FROM contact_messages WHERE service = :id');
        $statement->execute([':id' => $id]);
        return (int) $statement->fetchColumn();
    }

    /**
     * @return array{total: int, active: int, inactive: int}
     */
    public function statusCounts(): array
    {
        $statement = $this->pdo->query('SELECT is_active, COUNT(*) AS total FROM services GROUP BY is_active');
        $counts = ['total' => 0, 'active' => 0, 'inactive' => 0];
        if ($statement === false) {
            return $counts;
        }
        foreach ($statement->fetchAll() as $row) {
            $active = (int) $row['is_active'] === 1;
            $counts['total'] += (int) $row['total'];
            $counts[$active ? 'active' : 'inactive'] += (int) $row['total'];
        }
        return $counts;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recentUpdates(int $limit): array
    {
        $statement = $this->pdo->prepare('SELECT id, title, is_active, updated_at FROM services ORDER BY updated_at DESC, id DESC LIMIT :limit');
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $statement->fetchAll();
    }
}
