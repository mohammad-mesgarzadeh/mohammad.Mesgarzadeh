<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class MediaRepository
{
    private const BASE_SELECT = 'SELECT id, public_token, original_filename, storage_key, mime_type, file_extension,
        file_size, width, height, alt_text, caption, checksum, variants_json, created_at, updated_at
        FROM media';

    public function __construct(private readonly PDO $pdo)
    {
    }

    public function transaction(callable $callback): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $callback();
            $this->pdo->commit();
            return $result;
        } catch (\Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }
    }

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): int
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO media (public_token, original_filename, storage_key, mime_type, file_extension, file_size,
                width, height, alt_text, caption, checksum, variants_json, created_at, updated_at)
             VALUES (:public_token, :original_filename, :storage_key, :mime_type, :file_extension, :file_size,
                :width, :height, :alt_text, :caption, :checksum, :variants_json, :created_at, :updated_at)',
        );
        $statement->execute([
            ':public_token' => $data['public_token'],
            ':original_filename' => $data['original_filename'],
            ':storage_key' => $data['storage_key'],
            ':mime_type' => $data['mime_type'],
            ':file_extension' => $data['file_extension'],
            ':file_size' => $data['file_size'],
            ':width' => $data['width'],
            ':height' => $data['height'],
            ':alt_text' => $data['alt_text'],
            ':caption' => $data['caption'],
            ':checksum' => $data['checksum'],
            ':variants_json' => $data['variants_json'],
            ':created_at' => $data['created_at'],
            ':updated_at' => $data['updated_at'],
        ]);
        return (int) $this->pdo->lastInsertId();
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(self::BASE_SELECT . ' WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findByToken(string $token): ?array
    {
        $statement = $this->pdo->prepare(self::BASE_SELECT . ' WHERE public_token = :token LIMIT 1');
        $statement->execute([':token' => $token]);
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    public function existsToken(string $token): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM media WHERE public_token = :token LIMIT 1');
        $statement->execute([':token' => $token]);
        return $statement->fetchColumn() !== false;
    }

    /**
     * @param array{search: ?string, mimeType: ?string, sort: string, page: int, perPage: int} $filters
     * @return array{items: list<array<string, mixed>>, total: int}
     */
    public function paginate(array $filters): array
    {
        $conditions = [];
        $params = [];
        if ($filters['search'] !== null) {
            $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']);
            $like = '%' . $escaped . '%';
            $conditions[] = "(original_filename LIKE :s1 ESCAPE '!' OR alt_text LIKE :s2 ESCAPE '!' OR caption LIKE :s3 ESCAPE '!' OR public_token LIKE :s4 ESCAPE '!')";
            $params[':s1'] = $like;
            $params[':s2'] = $like;
            $params[':s3'] = $like;
            $params[':s4'] = $like;
        }
        if ($filters['mimeType'] !== null) {
            $conditions[] = 'mime_type = :mime_type';
            $params[':mime_type'] = $filters['mimeType'];
        }

        $where = $conditions === [] ? '' : ' WHERE ' . implode(' AND ', $conditions);
        $countStatement = $this->pdo->prepare('SELECT COUNT(*) FROM media' . $where);
        $countStatement->execute($params);
        $total = (int) $countStatement->fetchColumn();

        $order = match ($filters['sort']) {
            'created_asc' => 'created_at ASC, id ASC',
            'filename_asc' => 'original_filename ASC, id ASC',
            'filename_desc' => 'original_filename DESC, id DESC',
            'size_desc' => 'file_size DESC, id DESC',
            'size_asc' => 'file_size ASC, id ASC',
            default => 'created_at DESC, id DESC',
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
     * @param array<string, mixed> $updates
     */
    public function updateMetadata(int $id, array $updates): void
    {
        $fields = [];
        $params = [':id' => $id, ':updated_at' => gmdate('Y-m-d H:i:s')];
        foreach (['alt_text', 'caption'] as $column) {
            if (array_key_exists($column, $updates)) {
                $fields[] = $column . ' = :' . $column;
                $params[':' . $column] = $updates[$column];
            }
        }
        if ($fields === []) {
            return;
        }
        $fields[] = 'updated_at = :updated_at';
        $statement = $this->pdo->prepare('UPDATE media SET ' . implode(', ', $fields) . ' WHERE id = :id');
        $statement->execute($params);
    }

    public function deleteById(int $id): void
    {
        $this->pdo->prepare('DELETE FROM media WHERE id = :id')->execute([':id' => $id]);
    }
}
