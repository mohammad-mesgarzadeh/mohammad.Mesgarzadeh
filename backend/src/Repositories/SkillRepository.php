<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class SkillRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{search: ?string, active: ?bool, categoryId: ?string, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginateAdmin(array $filters): array
    {
        $conditions = [];
        $params = [];
        if ($filters['active'] !== null) {
            $conditions[] = 's.is_active = :active';
            $params[':active'] = $filters['active'] ? 1 : 0;
        }
        if ($filters['categoryId'] !== null) {
            $conditions[] = 's.category_id = :category_id';
            $params[':category_id'] = $filters['categoryId'];
        }
        if ($filters['search'] !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']);
            $like = '%' . $escaped . '%';
            $conditions[] = "(s.name LIKE :s1 ESCAPE '!' OR s.slug LIKE :s2 ESCAPE '!')";
            $params[':s1'] = $like;
            $params[':s2'] = $like;
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $count = $this->pdo->prepare('SELECT COUNT(*) FROM skills s' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();
        $order = match ($filters['sort']) {
            'name_asc' => 's.name ASC, s.id ASC',
            'name_desc' => 's.name DESC, s.id DESC',
            'order_asc' => 's.display_order ASC, s.id ASC',
            'order_desc' => 's.display_order DESC, s.id DESC',
            default => 's.updated_at DESC, s.id DESC',
        };
        $statement = $this->pdo->prepare(
            'SELECT s.*, c.title AS category_title FROM skills s INNER JOIN skill_categories c ON c.id = s.category_id' . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset',
        );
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
    public function publicSkills(): array
    {
        $statement = $this->pdo->query(
            'SELECT s.*, c.title AS category_title, c.description AS category_description, c.display_order AS category_order
             FROM skills s INNER JOIN skill_categories c ON c.id = s.category_id
             WHERE s.is_active = 1 ORDER BY c.display_order ASC, c.id ASC, s.display_order ASC, s.id ASC',
        );
        return $statement === false ? [] : $statement->fetchAll();
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare('SELECT s.*, c.title AS category_title FROM skills s INNER JOIN skill_categories c ON c.id = s.category_id WHERE s.id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function existsSlug(string $slug, ?int $excludeId = null): bool
    {
        $sql = 'SELECT 1 FROM skills WHERE slug = :slug';
        $params = [':slug' => $slug];
        if ($excludeId !== null) {
            $sql .= ' AND id <> :id';
            $params[':id'] = $excludeId;
        }
        $statement = $this->pdo->prepare($sql . ' LIMIT 1');
        $statement->execute($params);
        return $statement->fetchColumn() !== false;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $this->pdo->prepare(
            'INSERT INTO skills (name, slug, category_id, icon, display_order, featured, is_active, is_imported, created_at, updated_at)
             VALUES (:name, :slug, :category_id, :icon, :display_order, :featured, :is_active, :is_imported, :created_at, :updated_at)',
        )->execute([
            ':name' => $data['name'],
            ':slug' => $data['slug'],
            ':category_id' => $data['category_id'],
            ':icon' => $data['icon'],
            ':display_order' => $data['display_order'],
            ':featured' => $data['featured'],
            ':is_active' => $data['is_active'],
            ':is_imported' => $data['is_imported'],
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
            'UPDATE skills SET name = :name, slug = :slug, category_id = :category_id, icon = :icon, display_order = :display_order,
                featured = :featured, is_active = :is_active, updated_at = :updated_at WHERE id = :id',
        )->execute([
            ':name' => $data['name'],
            ':slug' => $data['slug'],
            ':category_id' => $data['category_id'],
            ':icon' => $data['icon'],
            ':display_order' => $data['display_order'],
            ':featured' => $data['featured'],
            ':is_active' => $data['is_active'],
            ':updated_at' => $data['updated_at'],
            ':id' => $id,
        ]);
    }

    public function delete(int $id): void
    {
        $this->pdo->prepare('DELETE FROM skills WHERE id = :id')->execute([':id' => $id]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function categories(): array
    {
        $statement = $this->pdo->query(
            'SELECT c.*, (SELECT COUNT(*) FROM skills s WHERE s.category_id = c.id) AS skill_count
             FROM skill_categories c ORDER BY c.display_order ASC, c.id ASC',
        );
        return $statement === false ? [] : $statement->fetchAll();
    }

    public function findCategory(string $id): ?array
    {
        $statement = $this->pdo->prepare('SELECT * FROM skill_categories WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function categoryUsageCount(string $id): int
    {
        $statement = $this->pdo->prepare('SELECT COUNT(*) FROM skills WHERE category_id = :id');
        $statement->execute([':id' => $id]);
        return (int) $statement->fetchColumn();
    }

    public function createCategory(string $id, string $title, string $description, int $displayOrder): void
    {
        $this->pdo->prepare(
            'INSERT INTO skill_categories (id, title, description, display_order, created_at, updated_at) VALUES (:id, :title, :description, :display_order, :created_at, :updated_at)',
        )->execute([
            ':id' => $id,
            ':title' => $title,
            ':description' => $description,
            ':display_order' => $displayOrder,
            ':created_at' => gmdate('Y-m-d H:i:s'),
            ':updated_at' => gmdate('Y-m-d H:i:s'),
        ]);
    }

    public function updateCategory(string $id, string $title, string $description, int $displayOrder): void
    {
        $this->pdo->prepare(
            'UPDATE skill_categories SET title = :title, description = :description, display_order = :display_order, updated_at = :updated_at WHERE id = :id',
        )->execute([
            ':title' => $title,
            ':description' => $description,
            ':display_order' => $displayOrder,
            ':updated_at' => gmdate('Y-m-d H:i:s'),
            ':id' => $id,
        ]);
    }

    public function deleteCategory(string $id): void
    {
        $this->pdo->prepare('DELETE FROM skill_categories WHERE id = :id')->execute([':id' => $id]);
    }

    /**
     * @return array{total: int, active: int}
     */
    public function statusCounts(): array
    {
        $statement = $this->pdo->query('SELECT COUNT(*) AS total, SUM(is_active = 1) AS active FROM skills');
        $row = $statement === false ? [] : $statement->fetch();
        return ['total' => (int) ($row['total'] ?? 0), 'active' => (int) ($row['active'] ?? 0)];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function findUsageByMediaToken(string $token): array
    {
        $escaped = '%' . str_replace(['!', '%', '_'], ['!!', '!%', '!_'], '/media/' . $token) . '%';
        $statement = $this->pdo->prepare("SELECT id, name, slug, is_active, icon FROM skills WHERE icon LIKE :icon ESCAPE '!' ORDER BY id ASC");
        $statement->execute([':icon' => $escaped]);
        $usage = [];
        foreach ($statement->fetchAll() as $row) {
            $usage[] = [
                'articleId' => (int) $row['id'],
                'title' => (string) $row['name'],
                'slug' => (string) $row['slug'],
                'status' => (int) $row['is_active'] === 1 ? 'published' : 'archived',
                'locations' => ['skill-icon'],
                'target' => 'skill',
            ];
        }
        return $usage;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recentUpdates(int $limit): array
    {
        $statement = $this->pdo->prepare('SELECT id, name AS title, is_active, updated_at FROM skills ORDER BY updated_at DESC, id DESC LIMIT :limit');
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $statement->fetchAll();
    }
}
