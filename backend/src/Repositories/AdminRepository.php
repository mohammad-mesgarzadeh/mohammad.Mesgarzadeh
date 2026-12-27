<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class AdminRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, email, password_hash, role, is_active, auth_version, last_login_at, password_changed_at, created_at, updated_at
             FROM administrators WHERE id = :id LIMIT 1',
        );
        $statement->execute([':id' => $id]);
        $row = $statement->fetch();

        return $row === false ? null : $row;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findByEmail(string $email): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, name, email, password_hash, role, is_active, auth_version, last_login_at, password_changed_at, created_at, updated_at
             FROM administrators WHERE email = :email LIMIT 1',
        );
        $statement->execute([':email' => $email]);
        $row = $statement->fetch();

        return $row === false ? null : $row;
    }

    public function existsByEmail(string $email): bool
    {
        $statement = $this->pdo->prepare('SELECT 1 FROM administrators WHERE email = :email LIMIT 1');
        $statement->execute([':email' => $email]);

        return $statement->fetchColumn() !== false;
    }

    public function create(string $name, string $email, string $passwordHash, string $role = 'admin'): int
    {
        $now = gmdate('Y-m-d H:i:s');
        $statement = $this->pdo->prepare(
            'INSERT INTO administrators (name, email, password_hash, role, is_active, password_changed_at, created_at, updated_at)
             VALUES (:name, :email, :password_hash, :role, 1, :password_changed_at, :created_at, :updated_at)',
        );
        $statement->execute([
            ':name' => $name,
            ':email' => $email,
            ':password_hash' => $passwordHash,
            ':role' => $role,
            ':password_changed_at' => $now,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        return (int) $this->pdo->lastInsertId();
    }

    public function updateLastLogin(int $id, string $timestamp): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE administrators SET last_login_at = :last_login_at, updated_at = :updated_at WHERE id = :id',
        );
        $statement->execute([
            ':last_login_at' => $timestamp,
            ':updated_at' => $timestamp,
            ':id' => $id,
        ]);
    }

    public function updatePasswordHash(int $id, string $hash, string $timestamp): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE administrators
             SET password_hash = :password_hash, password_changed_at = :password_changed_at, updated_at = :updated_at
             WHERE id = :id',
        );
        $statement->execute([
            ':password_hash' => $hash,
            ':password_changed_at' => $timestamp,
            ':updated_at' => $timestamp,
            ':id' => $id,
        ]);
    }

    public function updatePasswordAndBumpVersion(int $id, string $hash, string $timestamp): int
    {
        $statement = $this->pdo->prepare(
            'UPDATE administrators
             SET password_hash = :password_hash, password_changed_at = :password_changed_at,
                 auth_version = auth_version + 1, updated_at = :updated_at
             WHERE id = :id',
        );
        $statement->execute([
            ':password_hash' => $hash,
            ':password_changed_at' => $timestamp,
            ':updated_at' => $timestamp,
            ':id' => $id,
        ]);
        return $this->authVersion($id);
    }

    public function bumpAuthVersion(int $id): int
    {
        $this->pdo->prepare('UPDATE administrators SET auth_version = auth_version + 1, updated_at = :updated_at WHERE id = :id')
            ->execute([':updated_at' => gmdate('Y-m-d H:i:s'), ':id' => $id]);
        return $this->authVersion($id);
    }

    public function authVersion(int $id): int
    {
        $statement = $this->pdo->prepare('SELECT auth_version FROM administrators WHERE id = :id LIMIT 1');
        $statement->execute([':id' => $id]);
        $value = $statement->fetchColumn();
        return $value === false ? 0 : (int) $value;
    }
}
