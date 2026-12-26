<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class CategoryRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listAdmin(?string $search = null): array
    {
        $sql = 'SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
                       (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
                FROM categories c';
        $params = [];
        if ($search !== null && $search !== '') {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search);
            $like = '%' . $escaped . '%';
            $sql .= " WHERE (c.name LIKE :s1 ESCAPE '!' OR c.slug LIKE :s2 ESCAPE '!')";
            $params = [':s1' => $like, ':s2' => $like];
        }
        $sql .= ' ORDER BY c.name ASC, c.id ASC';

        $statement = $this->pdo->prepare($sql);
        $statement->execute($params);
        return $statement->fetchAll();
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function listPublic(): array
    {
        $sql = 'SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
                       (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND p.status = \'published\') AS post_count
                FROM categories c
                WHERE (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id AND p.status = \'published\') > 0
                ORDER BY c.name ASC, c.id ASC';
        return $this->pdo->query($sql)->fetchAll();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT c.id, c.name, c.slug, c.description, c.created_at, c.updated_at,
                    (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS post_count
             FROM categories c WHERE c.id = :id LIMIT 1',
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function exists(int $id): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM categories WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        return $statement->fetchColumn() !== false;
    }

    public function existsSlug(string $slug, ?int $excludeId = null): bool
    {
        $sql = 'SELECT 1 FROM categories WHERE slug = :slug';
        $params = [':slug' => $slug];
        if ($excludeId !== null) {
            $sql .= ' AND id <> :exclude_id';
            $params[':exclude_id'] = $excludeId;
        }
        $statement = $this->pdo->prepare($sql . ' LIMIT 1');
        $statement->execute($params);
        return $statement->fetchColumn() !== false;
    }

    public function create(string $name, string $slug, ?string $description): int
    {
        $now = gmdate('Y-m-d H:i:s');
        $statement = $this->pdo->prepare(
            'INSERT INTO categories (name, slug, description, created_at, updated_at)
             VALUES (:name, :slug, :description, :created_at, :updated_at)',
        );
        $statement->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':description' => $description,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, string $name, string $slug, ?string $description): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE categories SET name = :name, slug = :slug, description = :description, updated_at = :updated_at
             WHERE id = :id',
        );
        $statement->execute([
            ':name' => $name,
            ':slug' => $slug,
            ':description' => $description,
            ':updated_at' => gmdate('Y-m-d H:i:s'),
            ':id' => $id,
        ]);
    }

    public function delete(int $id): void
    {
        $statement = $this->pdo->prepare('DELETE FROM categories WHERE id = :id');
        $statement->execute([':id' => $id]);
    }

    public function countPosts(int $id): int
    {
        $statement = $this->pdo->prepare('SELECT COUNT(*) FROM posts WHERE category_id = :id');
        $statement->execute([':id' => $id]);
        return (int) $statement->fetchColumn();
    }
}
