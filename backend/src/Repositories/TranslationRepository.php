<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class TranslationRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return array<string, mixed>|null
     */
    public function find(string $entityType, string $entityId, string $locale): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, entity_type, entity_id, locale, status, slug, fields_json, created_at, updated_at
             FROM content_translations
             WHERE entity_type = :entity_type AND entity_id = :entity_id AND locale = :locale
             LIMIT 1',
        );
        $statement->execute([
            ':entity_type' => $entityType,
            ':entity_id' => $entityId,
            ':locale' => $locale,
        ]);
        $row = $statement->fetch(PDO::FETCH_ASSOC);
        return $row === false ? null : $this->hydrate($row);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findPublished(string $entityType, string $entityId, string $locale): ?array
    {
        $row = $this->find($entityType, $entityId, $locale);
        return $row !== null && $row['status'] === 'published' ? $row : null;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function allForEntity(string $entityType, string $entityId): array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, entity_type, entity_id, locale, status, slug, fields_json, created_at, updated_at
             FROM content_translations
             WHERE entity_type = :entity_type AND entity_id = :entity_id
             ORDER BY locale ASC',
        );
        $statement->execute([':entity_type' => $entityType, ':entity_id' => $entityId]);
        return array_map(fn (array $row): array => $this->hydrate($row), $statement->fetchAll(PDO::FETCH_ASSOC));
    }

    /**
     * @param list<string> $entityIds
     * @return array<string, array<string, mixed>> keyed by entity id
     */
    public function publishedForEntities(string $entityType, array $entityIds, string $locale): array
    {
        if ($entityIds === []) {
            return [];
        }
        $placeholders = implode(',', array_fill(0, count($entityIds), '?'));
        $statement = $this->pdo->prepare(
            "SELECT id, entity_type, entity_id, locale, status, slug, fields_json, created_at, updated_at
             FROM content_translations
             WHERE entity_type = ? AND locale = ? AND status = 'published'
               AND entity_id IN ($placeholders)",
        );
        $statement->execute(array_merge([$entityType, $locale], $entityIds));
        $result = [];
        foreach ($statement->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $hydrated = $this->hydrate($row);
            $result[(string) $hydrated['entityId']] = $hydrated;
        }
        return $result;
    }

    public function findEntityIdBySlug(string $entityType, string $slug, string $locale): ?string
    {
        $statement = $this->pdo->prepare(
            "SELECT entity_id FROM content_translations
             WHERE entity_type = :entity_type AND locale = :locale AND status = 'published' AND slug = :slug
             LIMIT 1",
        );
        $statement->execute([
            ':entity_type' => $entityType,
            ':locale' => $locale,
            ':slug' => $slug,
        ]);
        $value = $statement->fetchColumn();
        return $value === false ? null : (string) $value;
    }

    public function slugExists(string $entityType, string $locale, string $slug, ?string $excludeEntityId = null): bool
    {
        $sql = 'SELECT 1 FROM content_translations
                WHERE entity_type = :entity_type AND locale = :locale AND slug = :slug';
        $params = [':entity_type' => $entityType, ':locale' => $locale, ':slug' => $slug];
        if ($excludeEntityId !== null) {
            $sql .= ' AND entity_id <> :exclude_id';
            $params[':exclude_id'] = $excludeEntityId;
        }
        $sql .= ' LIMIT 1';
        $statement = $this->pdo->prepare($sql);
        $statement->execute($params);
        return $statement->fetchColumn() !== false;
    }

    /**
     * @param array<string, mixed> $fields
     * @return array<string, mixed>
     */
    public function upsert(
        string $entityType,
        string $entityId,
        string $locale,
        string $status,
        ?string $slug,
        array $fields,
    ): array {
        $now = gmdate('Y-m-d H:i:s');
        $driver = (string) $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        $conflict = $driver === 'sqlite'
            ? 'ON CONFLICT(entity_type, entity_id, locale) DO UPDATE SET
                status = excluded.status,
                slug = excluded.slug,
                fields_json = excluded.fields_json,
                updated_at = excluded.updated_at'
            : 'ON DUPLICATE KEY UPDATE
                status = VALUES(status),
                slug = VALUES(slug),
                fields_json = VALUES(fields_json),
                updated_at = VALUES(updated_at)';
        $statement = $this->pdo->prepare(
            'INSERT INTO content_translations
                (entity_type, entity_id, locale, status, slug, fields_json, created_at, updated_at)
             VALUES
                (:entity_type, :entity_id, :locale, :status, :slug, :fields_json, :created_at, :updated_at) ' . $conflict,
        );
        $statement->execute([
            ':entity_type' => $entityType,
            ':entity_id' => $entityId,
            ':locale' => $locale,
            ':status' => $status,
            ':slug' => $slug,
            ':fields_json' => json_encode($fields, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);
        return $this->find($entityType, $entityId, $locale) ?? [];
    }

    public function delete(string $entityType, string $entityId, string $locale): void
    {
        $statement = $this->pdo->prepare(
            'DELETE FROM content_translations
             WHERE entity_type = :entity_type AND entity_id = :entity_id AND locale = :locale',
        );
        $statement->execute([
            ':entity_type' => $entityType,
            ':entity_id' => $entityId,
            ':locale' => $locale,
        ]);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function hydrate(array $row): array
    {
        $fields = [];
        if (is_string($row['fields_json'] ?? null) && $row['fields_json'] !== '') {
            $decoded = json_decode($row['fields_json'], true);
            if (is_array($decoded)) {
                $fields = $decoded;
            }
        }
        return [
            'id' => (int) $row['id'],
            'entityType' => (string) $row['entity_type'],
            'entityId' => (string) $row['entity_id'],
            'locale' => (string) $row['locale'],
            'status' => (string) $row['status'],
            'slug' => $row['slug'] === null ? null : (string) $row['slug'],
            'fields' => $fields,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }
}
