<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;
use Throwable;

final class ProjectRepository
{
    private const BASE_SELECT = 'SELECT p.*, c.label AS category_label, c.short_label AS category_short_label
        FROM projects p INNER JOIN project_categories c ON c.id = p.category_id';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{search: ?string, status: ?string, categoryId: ?string, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginateAdmin(array $filters): array
    {
        $conditions = [];
        $params = [];
        if ($filters['status'] !== null) {
            $conditions[] = 'p.status = :status';
            $params[':status'] = $filters['status'];
        }
        if ($filters['categoryId'] !== null) {
            $conditions[] = 'p.category_id = :category_id';
            $params[':category_id'] = $filters['categoryId'];
        }
        if ($filters['search'] !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']);
            $like = '%' . $escaped . '%';
            $conditions[] = "(p.title LIKE :s1 ESCAPE '!' OR p.slug LIKE :s2 ESCAPE '!' OR p.short_description LIKE :s3 ESCAPE '!')";
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
        }
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $count = $this->pdo->prepare('SELECT COUNT(*) FROM projects p' . $where);
        $count->execute($params);
        $total = (int) $count->fetchColumn();

        $order = match ($filters['sort']) {
            'title_asc' => 'p.title ASC, p.id ASC',
            'title_desc' => 'p.title DESC, p.id DESC',
            'order_asc' => 'p.display_order ASC, p.id ASC',
            'order_desc' => 'p.display_order DESC, p.id DESC',
            'updated_asc' => 'p.updated_at ASC, p.id ASC',
            default => 'p.updated_at DESC, p.id DESC',
        };
        $statement = $this->pdo->prepare(
            self::BASE_SELECT . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset',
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
    public function published(): array
    {
        $statement = $this->pdo->query(
            self::BASE_SELECT . " WHERE p.status = 'published' ORDER BY p.display_order ASC, p.id ASC",
        );
        return $statement === false ? [] : $statement->fetchAll();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findPublishedBySlug(string $slug): ?array
    {
        $statement = $this->pdo->prepare(self::BASE_SELECT . " WHERE p.slug = :slug AND p.status = 'published' LIMIT 1");
        $statement->execute([':slug' => $slug]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(self::BASE_SELECT . ' WHERE p.id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function existsSlug(string $slug, ?int $excludeId = null): bool
    {
        $sql = 'SELECT 1 FROM projects WHERE slug = :slug';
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
        $statement = $this->pdo->prepare(
            'INSERT INTO projects (title, slug, short_description, description, category_id, features_json, technologies_json,
                github_url, live_url, cover_image_url, image_alt, image_width, image_height, accent, featured, status,
                display_order, meta_title, meta_description, is_imported, created_at, updated_at)
             VALUES (:title, :slug, :short_description, :description, :category_id, :features_json, :technologies_json,
                :github_url, :live_url, :cover_image_url, :image_alt, :image_width, :image_height, :accent, :featured, :status,
                :display_order, :meta_title, :meta_description, :is_imported, :created_at, :updated_at)',
        );
        $statement->execute([
            ':title' => $data['title'],
            ':slug' => $data['slug'],
            ':short_description' => $data['short_description'],
            ':description' => $data['description'],
            ':category_id' => $data['category_id'],
            ':features_json' => $data['features_json'],
            ':technologies_json' => $data['technologies_json'],
            ':github_url' => $data['github_url'],
            ':live_url' => $data['live_url'],
            ':cover_image_url' => $data['cover_image_url'],
            ':image_alt' => $data['image_alt'],
            ':image_width' => $data['image_width'],
            ':image_height' => $data['image_height'],
            ':accent' => $data['accent'],
            ':featured' => $data['featured'],
            ':status' => $data['status'],
            ':display_order' => $data['display_order'],
            ':meta_title' => $data['meta_title'],
            ':meta_description' => $data['meta_description'],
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
        $statement = $this->pdo->prepare(
            'UPDATE projects SET title = :title, slug = :slug, short_description = :short_description,
                description = :description, category_id = :category_id, features_json = :features_json,
                technologies_json = :technologies_json, github_url = :github_url, live_url = :live_url,
                cover_image_url = :cover_image_url, image_alt = :image_alt, image_width = :image_width,
                image_height = :image_height, accent = :accent, featured = :featured, display_order = :display_order,
                meta_title = :meta_title, meta_description = :meta_description, updated_at = :updated_at
             WHERE id = :id',
        );
        $statement->execute([
            ':title' => $data['title'],
            ':slug' => $data['slug'],
            ':short_description' => $data['short_description'],
            ':description' => $data['description'],
            ':category_id' => $data['category_id'],
            ':features_json' => $data['features_json'],
            ':technologies_json' => $data['technologies_json'],
            ':github_url' => $data['github_url'],
            ':live_url' => $data['live_url'],
            ':cover_image_url' => $data['cover_image_url'],
            ':image_alt' => $data['image_alt'],
            ':image_width' => $data['image_width'],
            ':image_height' => $data['image_height'],
            ':accent' => $data['accent'],
            ':featured' => $data['featured'],
            ':display_order' => $data['display_order'],
            ':meta_title' => $data['meta_title'],
            ':meta_description' => $data['meta_description'],
            ':updated_at' => $data['updated_at'],
            ':id' => $id,
        ]);
    }

    public function updateStatus(int $id, string $status): void
    {
        $statement = $this->pdo->prepare('UPDATE projects SET status = :status, updated_at = :updated_at WHERE id = :id');
        $statement->execute([':status' => $status, ':updated_at' => gmdate('Y-m-d H:i:s'), ':id' => $id]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function categories(): array
    {
        $statement = $this->pdo->query('SELECT * FROM project_categories ORDER BY display_order ASC, id ASC');
        return $statement === false ? [] : $statement->fetchAll();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findCategory(string $id): ?array
    {
        $statement = $this->pdo->prepare('SELECT * FROM project_categories WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function categoryUsageCount(string $id): int
    {
        $statement = $this->pdo->prepare('SELECT COUNT(*) FROM projects WHERE category_id = :id');
        $statement->execute([':id' => $id]);
        return (int) $statement->fetchColumn();
    }

    public function createCategory(string $id, string $label, string $shortLabel, int $displayOrder): void
    {
        $this->pdo->prepare(
            'INSERT INTO project_categories (id, label, short_label, display_order, created_at, updated_at)
             VALUES (:id, :label, :short_label, :display_order, :created_at, :updated_at)',
        )->execute([
            ':id' => $id,
            ':label' => $label,
            ':short_label' => $shortLabel,
            ':display_order' => $displayOrder,
            ':created_at' => gmdate('Y-m-d H:i:s'),
            ':updated_at' => gmdate('Y-m-d H:i:s'),
        ]);
    }

    public function updateCategory(string $id, string $label, string $shortLabel, int $displayOrder): void
    {
        $this->pdo->prepare(
            'UPDATE project_categories SET label = :label, short_label = :short_label, display_order = :display_order, updated_at = :updated_at WHERE id = :id',
        )->execute([
            ':label' => $label,
            ':short_label' => $shortLabel,
            ':display_order' => $displayOrder,
            ':updated_at' => gmdate('Y-m-d H:i:s'),
            ':id' => $id,
        ]);
    }

    public function deleteCategory(string $id): void
    {
        $this->pdo->prepare('DELETE FROM project_categories WHERE id = :id')->execute([':id' => $id]);
    }

    /**
     * @return array{total: int, published: int, draft: int, archived: int}
     */
    public function statusCounts(): array
    {
        $counts = ['total' => 0, 'published' => 0, 'draft' => 0, 'archived' => 0];
        $statement = $this->pdo->query('SELECT status, COUNT(*) AS total FROM projects GROUP BY status');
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
        $statement = $this->pdo->prepare('SELECT id, title, slug, status, updated_at FROM projects ORDER BY updated_at DESC, id DESC LIMIT :limit');
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $statement->fetchAll();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function findUsageByMediaToken(string $token): array
    {
        $escaped = '%' . str_replace(['!', '%', '_'], ['!!', '!%', '!_'], '/media/' . $token) . '%';
        $statement = $this->pdo->prepare("SELECT id, title, slug, status, cover_image_url FROM projects WHERE cover_image_url LIKE :cover ESCAPE '!' ORDER BY id ASC");
        $statement->execute([':cover' => $escaped]);
        $usage = [];
        foreach ($statement->fetchAll() as $row) {
            $usage[] = [
                'articleId' => (int) $row['id'],
                'title' => (string) $row['title'],
                'slug' => (string) $row['slug'],
                'status' => (string) $row['status'],
                'locations' => ['project-cover'],
                'target' => 'project',
            ];
        }
        return $usage;
    }
}
