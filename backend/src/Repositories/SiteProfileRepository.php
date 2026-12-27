<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class SiteProfileRepository
{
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
     * @return array<string, mixed>|null
     */
    public function get(): ?array
    {
        $statement = $this->pdo->query('SELECT * FROM site_profile WHERE id = 1 LIMIT 1');
        if ($statement === false) {
            return null;
        }
        $row = $statement->fetch();
        return $row === false ? null : $row;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function save(array $data): void
    {
        $now = gmdate('Y-m-d H:i:s');
        $exists = $this->get() !== null;
        if ($exists) {
            $this->pdo->prepare(
                'UPDATE site_profile SET full_name = :full_name, professional_title = :professional_title, short_bio = :short_bio,
                    biography = :biography, location = :location, avatar_media_id = :avatar_media_id, avatar_url = :avatar_url,
                    public_email = :public_email, resume_url = :resume_url, updated_at = :updated_at WHERE id = 1',
            )->execute([
                ':full_name' => $data['full_name'],
                ':professional_title' => $data['professional_title'],
                ':short_bio' => $data['short_bio'],
                ':biography' => $data['biography'],
                ':location' => $data['location'],
                ':avatar_media_id' => $data['avatar_media_id'],
                ':avatar_url' => $data['avatar_url'],
                ':public_email' => $data['public_email'],
                ':resume_url' => $data['resume_url'],
                ':updated_at' => $now,
            ]);
            return;
        }
        $this->pdo->prepare(
            'INSERT INTO site_profile (id, full_name, professional_title, short_bio, biography, location, avatar_media_id, avatar_url, public_email, resume_url, created_at, updated_at)
             VALUES (1, :full_name, :professional_title, :short_bio, :biography, :location, :avatar_media_id, :avatar_url, :public_email, :resume_url, :created_at, :updated_at)',
        )->execute([
            ':full_name' => $data['full_name'],
            ':professional_title' => $data['professional_title'],
            ':short_bio' => $data['short_bio'],
            ':biography' => $data['biography'],
            ':location' => $data['location'],
            ':avatar_media_id' => $data['avatar_media_id'],
            ':avatar_url' => $data['avatar_url'],
            ':public_email' => $data['public_email'],
            ':resume_url' => $data['resume_url'],
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);
    }
}
