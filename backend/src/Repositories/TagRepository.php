<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;
use Throwable;

final class TagRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listAdmin(?string $search = null): array
    {
        $sql = 'SELECT t.id, t.name, t.slug, t.created_at, t.updated_at,
                       (SELECT COUNT(*) FROM post_tags pt WHERE pt.tag_id = t.id) AS post_count
                FROM tags t';
        $params = [];
        if ($search !== null && $search !== '') {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search);
            $like = '%' . $escaped . '%';
            $sql .= " WHERE (t.name LIKE :s1 ESCAPE '!' OR t.slug LIKE :s2 ESCAPE '!')";
            $params = [':s1' => $like, ':s2' => $like];
        }
        $sql .= ' ORDER BY t.name ASC, t.id ASC';

        $statement = $this->pdo->prepare($sql);
        $statement->execute($params);
        return $statement->fetchAll();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listPublic(): array
    {
        $sql = 'SELECT t.id, t.name, t.slug, t.created_at, t.updated_at, COUNT(DISTINCT p.id) AS post_count
                FROM tags t
                INNER JOIN post_tags pt ON pt.tag_id = t.id
                INNER JOIN posts p ON p.id = pt.post_id AND p.status = \'published\'
                GROUP BY t.id, t.name, t.slug, t.created_at, t.updated_at
                HAVING COUNT(DISTINCT p.id) > 0
                ORDER BY t.name ASC, t.id ASC';
        return $this->pdo->query($sql)->fetchAll();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT t.id, t.name, t.slug, t.created_at, t.updated_at,
                    (SELECT COUNT(*) FROM post_tags pt WHERE pt.tag_id = t.id) AS post_count
             FROM tags t WHERE t.id = :id LIMIT 1',
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @param list<int> $ids
     * @return list<array<string, mixed>>
     */
    public function findByIds(array $ids): array
    {
        $ids = array_values(array_unique(array_filter($ids, static fn (int $id): bool => $id > 0)));
        if ($ids === []) {
            return [];
        }
        $placeholders = implode(', ', array_fill(0, count($ids), '?'));
        $statement = $this->pdo->prepare(
            "SELECT id, name, slug FROM tags WHERE id IN ({$placeholders}) ORDER BY id ASC",
        );
        $statement->execute($ids);
        return $statement->fetchAll();
    }

    public function existsSlug(string $slug, ?int $excludeId = null): bool
    {
        $sql = 'SELECT 1 FROM tags WHERE slug = :slug';
        $params = [':slug' => $slug];
        if ($excludeId !== null) {
            $sql .= ' AND id <> :exclude_id';
            $params[':exclude_id'] = $excludeId;
        }
        $statement = $this->pdo->prepare($sql . ' LIMIT 1');
        $statement->execute($params);
        return $statement->fetchColumn() !== false;
    }

    public function create(string $name, string $slug): int
    {
        $now = gmdate('Y-m-d H:i:s');
        $statement = $this->pdo->prepare(
            'INSERT INTO tags (name, slug, created_at, updated_at)
             VALUES (:name, :slug, :created_at, :updated_at)',
        );
        $statement->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, string $name, string $slug): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE tags SET name = :name, slug = :slug, updated_at = :updated_at WHERE id = :id',
        );
        $statement->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':updated_at' => gmdate('Y-m-d H:i:s'),
            ':id' => $id,
        ]);
    }

    public function delete(int $id): void
    {
        $this->pdo->beginTransaction();
        try {
            $this->pdo->prepare('DELETE FROM post_tags WHERE tag_id = :id')->execute([':id' => $id]);
            $this->pdo->prepare('DELETE FROM tags WHERE id = :id')->execute([':id' => $id]);
            $this->pdo->commit();
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    public function countUsage(int $id): int
    {
        $statement = $this->pdo->prepare('SELECT COUNT(*) FROM post_tags WHERE tag_id = :id');
        $statement->execute([':id' => $id]);
        return (int) $statement->fetchColumn();
    }
}
