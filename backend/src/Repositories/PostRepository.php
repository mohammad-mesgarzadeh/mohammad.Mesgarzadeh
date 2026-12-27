<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;
use Throwable;

final class PostRepository
{
    private const BASE_SELECT = 'SELECT p.id, p.title, p.slug, p.excerpt, p.content_json, p.cover_image_url, p.status,
        p.is_featured, p.category_id, p.meta_title, p.meta_description, p.published_at, p.created_at, p.updated_at,
        c.name AS category_name, c.slug AS category_slug
        FROM posts p LEFT JOIN categories c ON c.id = p.category_id';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array{search: ?string, category: ?string, tag: ?string, featured: ?bool, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginatePublic(array $filters): array
    {
        $conditions = ["p.status = 'published'"];
        $params = [];
        $this->applySearch($conditions, $params, $filters['search']);
        if ($filters['category'] !== null) {
            $conditions[] = 'c.slug = :category';
            $params[':category'] = $filters['category'];
        }
        if ($filters['tag'] !== null) {
            $conditions[] = 'EXISTS (SELECT 1 FROM post_tags ptf INNER JOIN tags tf ON tf.id = ptf.tag_id
                WHERE ptf.post_id = p.id AND tf.slug = :tag_slug)';
            $params[':tag_slug'] = $filters['tag'];
        }
        if ($filters['featured'] !== null) {
            $conditions[] = 'p.is_featured = :featured';
            $params[':featured'] = $filters['featured'] ? 1 : 0;
        }

        $order = match ($filters['sort']) {
            'oldest' => 'p.published_at ASC, p.id ASC',
            'updated' => 'p.updated_at DESC, p.id DESC',
            default => 'p.published_at DESC, p.id DESC',
        };

        return $this->paginate($conditions, $params, $order, $filters['page'], $filters['perPage']);
    }

    /**
     * @param array{search: ?string, status: ?string, categoryId: ?int, tagId: ?int, sort: string, page: int, perPage: int} $filters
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
        $this->applySearch($conditions, $params, $filters['search']);
        if ($filters['categoryId'] !== null) {
            $conditions[] = 'p.category_id = :category_id';
            $params[':category_id'] = $filters['categoryId'];
        }
        if ($filters['tagId'] !== null) {
            $conditions[] = 'EXISTS (SELECT 1 FROM post_tags pta WHERE pta.post_id = p.id AND pta.tag_id = :tag_id)';
            $params[':tag_id'] = $filters['tagId'];
        }

        $order = match ($filters['sort']) {
            'updated_asc' => 'p.updated_at ASC, p.id ASC',
            'published_desc' => 'p.published_at DESC, p.id DESC',
            'published_asc' => 'p.published_at ASC, p.id ASC',
            'created_desc' => 'p.created_at DESC, p.id DESC',
            'created_asc' => 'p.created_at ASC, p.id ASC',
            default => 'p.updated_at DESC, p.id DESC',
        };

        return $this->paginate($conditions, $params, $order, $filters['page'], $filters['perPage']);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findPublishedBySlug(string $slug): ?array
    {
        $statement = $this->pdo->prepare(
            self::BASE_SELECT . " WHERE p.slug = :slug AND p.status = 'published' LIMIT 1",
        );
        $statement->execute([':slug' => $slug]);
        $row = $statement->fetch();
        if ($row === false) {
            return null;
        }
        $hydrated = $this->hydrateTags([$row]);
        return $hydrated[0] ?? null;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(self::BASE_SELECT . ' WHERE p.id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        if ($row === false) {
            return null;
        }
        $hydrated = $this->hydrateTags([$row]);
        return $hydrated[0] ?? null;
    }

    public function existsBySlug(string $slug, ?int $excludeId = null): bool
    {
        $sql = 'SELECT 1 FROM posts WHERE slug = :slug';
        $params = [':slug' => $slug];
        if ($excludeId !== null) {
            $sql .= ' AND id <> :exclude_id';
            $params[':exclude_id'] = $excludeId;
        }
        $statement = $this->pdo->prepare($sql . ' LIMIT 1');
        $statement->execute($params);
        return $statement->fetchColumn() !== false;
    }

    /**
     * @param array<string, mixed> $data
     * @param list<int> $tagIds
     */
    public function createPost(array $data, array $tagIds): int
    {
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare(
                'INSERT INTO posts (title, slug, excerpt, content_json, cover_image_url, status, is_featured,
                    category_id, meta_title, meta_description, published_at, created_at, updated_at)
                 VALUES (:title, :slug, :excerpt, :content_json, :cover_image_url, :status, :is_featured,
                    :category_id, :meta_title, :meta_description, :published_at, :created_at, :updated_at)',
            );
            $statement->execute([
                ':title' => $data['title'],
                ':slug' => $data['slug'],
                ':excerpt' => $data['excerpt'],
                ':content_json' => $data['content_json'],
                ':cover_image_url' => $data['cover_image_url'],
                ':status' => $data['status'],
                ':is_featured' => $data['is_featured'],
                ':category_id' => $data['category_id'],
                ':meta_title' => $data['meta_title'],
                ':meta_description' => $data['meta_description'],
                ':published_at' => $data['published_at'],
                ':created_at' => $data['created_at'],
                ':updated_at' => $data['updated_at'],
            ]);
            $postId = (int) $this->pdo->lastInsertId();
            $this->replaceTags($postId, $tagIds);
            $this->pdo->commit();
            return $postId;
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    /**
     * @param array<string, mixed> $data
     * @param list<int> $tagIds
     */
    public function updatePost(int $id, array $data, array $tagIds): void
    {
        $this->pdo->beginTransaction();
        try {
            $statement = $this->pdo->prepare(
                'UPDATE posts SET title = :title, slug = :slug, excerpt = :excerpt, content_json = :content_json,
                    cover_image_url = :cover_image_url, is_featured = :is_featured, category_id = :category_id,
                    meta_title = :meta_title, meta_description = :meta_description, updated_at = :updated_at
                 WHERE id = :id',
            );
            $statement->execute([
                ':title' => $data['title'],
                ':slug' => $data['slug'],
                ':excerpt' => $data['excerpt'],
                ':content_json' => $data['content_json'],
                ':cover_image_url' => $data['cover_image_url'],
                ':is_featured' => $data['is_featured'],
                ':category_id' => $data['category_id'],
                ':meta_title' => $data['meta_title'],
                ':meta_description' => $data['meta_description'],
                ':updated_at' => $data['updated_at'],
                ':id' => $id,
            ]);
            $this->replaceTags($id, $tagIds);
            $this->pdo->commit();
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    public function updateStatus(int $id, string $status, ?string $publishedAt = null): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE posts SET status = :status, updated_at = :updated_at,
                published_at = COALESCE(:published_at, published_at)
             WHERE id = :id',
        );
        $statement->bindValue(':status', $status, PDO::PARAM_STR);
        $statement->bindValue(':updated_at', gmdate('Y-m-d H:i:s'), PDO::PARAM_STR);
        $statement->bindValue(':published_at', $publishedAt, $publishedAt === null ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $statement->bindValue(':id', $id, PDO::PARAM_INT);
        $statement->execute();
    }

    /**
     * @return array{total: int, draft: int, published: int, archived: int}
     */
    public function statusCounts(): array
    {
        $counts = ['total' => 0, 'draft' => 0, 'published' => 0, 'archived' => 0];
        $statement = $this->pdo->query('SELECT status, COUNT(*) AS total FROM posts GROUP BY status');
        if ($statement === false) {
            return $counts;
        }
        foreach ($statement->fetchAll() as $row) {
            $status = (string) ($row['status'] ?? '');
            if (in_array($status, ['draft', 'published', 'archived'], true)) {
                $counts[$status] = (int) $row['total'];
                $counts['total'] += (int) $row['total'];
            }
        }
        return $counts;
    }

    public function latestPublishedAt(): ?string
    {
        $statement = $this->pdo->query("SELECT MAX(published_at) FROM posts WHERE status = 'published'");
        if ($statement === false) {
            return null;
        }
        $value = $statement->fetchColumn();
        return is_string($value) && $value !== '' ? $value : null;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recentUpdates(int $limit): array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, title, slug, status, updated_at FROM posts ORDER BY updated_at DESC, id DESC LIMIT :limit',
        );
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $statement->fetchAll();
    }

    /**
     * @param list<int> $tagIds
     * @return list<array<string, mixed>>
     */
    public function relatedPosts(int $postId, ?int $categoryId, array $tagIds, int $limit): array
    {
        $conditions = ["p.status = 'published'", 'p.id <> :post_id'];
        $params = [':post_id' => $postId];
        $relevance = [];
        if ($categoryId !== null) {
            $relevance[] = 'p.category_id = :category_id';
            $params[':category_id'] = $categoryId;
        }
        if ($tagIds !== []) {
            $placeholders = [];
            foreach ($tagIds as $index => $tagId) {
                $placeholder = ':rel_tag_' . $index;
                $placeholders[] = $placeholder;
                $params[$placeholder] = $tagId;
            }
            $relevance[] = 'EXISTS (SELECT 1 FROM post_tags prt WHERE prt.post_id = p.id AND prt.tag_id IN (' . implode(', ', $placeholders) . '))';
        }
        if ($relevance !== []) {
            $conditions[] = '(' . implode(' OR ', $relevance) . ')';
        }

        $sql = self::BASE_SELECT . ' WHERE ' . implode(' AND ', $conditions) . ' ORDER BY p.published_at DESC, p.id DESC LIMIT :limit';
        $statement = $this->pdo->prepare($sql);
        foreach ($params as $name => $value) {
            $statement->bindValue($name, $value);
        }
        $statement->bindValue(':limit', max(1, $limit), PDO::PARAM_INT);
        $statement->execute();
        return $this->hydrateTags($statement->fetchAll());
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publishedForExport(): array
    {
        $statement = $this->pdo->query(
            self::BASE_SELECT . " WHERE p.status = 'published' ORDER BY p.published_at DESC, p.id DESC",
        );
        if ($statement === false) {
            return [];
        }
        return $this->hydrateTags($statement->fetchAll());
    }

    /**
     * @param list<string> $conditions
     * @param array<string, mixed> $params
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    private function paginate(array $conditions, array $params, string $order, int $page, int $perPage): array
    {
        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $from = ' FROM posts p LEFT JOIN categories c ON c.id = p.category_id';

        $countStatement = $this->pdo->prepare('SELECT COUNT(*)' . $from . $where);
        $countStatement->execute($params);
        $total = (int) $countStatement->fetchColumn();

        $statement = $this->pdo->prepare(
            self::BASE_SELECT . $where . ' ORDER BY ' . $order . ' LIMIT :limit OFFSET :offset',
        );
        foreach ($params as $name => $value) {
            $statement->bindValue($name, $value);
        }
        $statement->bindValue(':limit', $perPage, PDO::PARAM_INT);
        $statement->bindValue(':offset', max(0, ($page - 1) * $perPage), PDO::PARAM_INT);
        $statement->execute();

        return [
            'items' => $this->hydrateTags($statement->fetchAll()),
            'total' => $total,
        ];
    }

    /**
     * @param list<string> $conditions
     * @param array<string, mixed> $params
     */
    private function applySearch(array &$conditions, array &$params, ?string $search): void
    {
        if ($search === null || $search === '') {
            return;
        }
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search);
        $like = '%' . $escaped . '%';
        $conditions[] = "(p.title LIKE :s1 ESCAPE '!' OR p.excerpt LIKE :s2 ESCAPE '!' OR p.content_json LIKE :s3 ESCAPE '!')";
        $params[':s1'] = $like;
        $params[':s2'] = $like;
        $params[':s3'] = $like;
    }

    /**
     * @param list<array<string, mixed>> $rows
     * @return list<array<string, mixed>>
     */
    private function hydrateTags(array $rows): array
    {
        if ($rows === []) {
            return $rows;
        }
        $ids = array_map(static fn (array $row): int => (int) $row['id'], $rows);
        $placeholders = implode(', ', array_fill(0, count($ids), '?'));
        $statement = $this->pdo->prepare(
            "SELECT pt.post_id, t.id, t.name, t.slug
             FROM post_tags pt INNER JOIN tags t ON t.id = pt.tag_id
             WHERE pt.post_id IN ({$placeholders})
             ORDER BY t.name ASC, t.id ASC",
        );
        $statement->execute($ids);
        $grouped = [];
        foreach ($statement->fetchAll() as $tagRow) {
            $postId = (int) $tagRow['post_id'];
            $grouped[$postId][] = [
                'id' => (int) $tagRow['id'],
                'name' => (string) $tagRow['name'],
                'slug' => (string) $tagRow['slug'],
            ];
        }
        foreach ($rows as &$row) {
            $postId = (int) $row['id'];
            $row['tags'] = $grouped[$postId] ?? [];
        }
        unset($row);
        return $rows;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function findUsageByMediaToken(string $token): array
    {
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $token);
        $like = '%' . $escaped . '%';
        $statement = $this->pdo->prepare(
            "SELECT id, title, slug, status, cover_image_url, content_json
             FROM posts
             WHERE cover_image_url LIKE :cover ESCAPE '!' OR content_json LIKE :content ESCAPE '!'
             ORDER BY id ASC",
        );
        $statement->execute([':cover' => $like, ':content' => $like]);

        $usage = [];
        $needle = '/media/' . $token;
        foreach ($statement->fetchAll() as $row) {
            $locations = [];
            if (is_string($row['cover_image_url'] ?? null) && str_contains((string) $row['cover_image_url'], $needle)) {
                $locations[] = 'cover';
            }
            $content = (string) ($row['content_json'] ?? '');
            if (str_contains($content, $needle) || str_contains($content, '"mediaToken":"' . $token . '"')) {
                $locations[] = 'content';
            }
            if ($locations === []) {
                continue;
            }
            $usage[] = [
                'articleId' => (int) $row['id'],
                'title' => (string) $row['title'],
                'slug' => (string) $row['slug'],
                'status' => (string) $row['status'],
                'locations' => $locations,
                'target' => 'post',
            ];
        }
        return $usage;
    }

    /**
     * @param list<int> $tagIds
     */
    private function replaceTags(int $postId, array $tagIds): void
    {
        $this->pdo->prepare('DELETE FROM post_tags WHERE post_id = :post_id')->execute([':post_id' => $postId]);
        if ($tagIds === []) {
            return;
        }
        $insert = $this->pdo->prepare(
            'INSERT INTO post_tags (post_id, tag_id, created_at) VALUES (:post_id, :tag_id, :created_at)',
        );
        $now = gmdate('Y-m-d H:i:s');
        foreach (array_values(array_unique($tagIds)) as $tagId) {
            $insert->execute([
                ':post_id' => $postId,
                ':tag_id' => $tagId,
                ':created_at' => $now,
            ]);
        }
    }
}
