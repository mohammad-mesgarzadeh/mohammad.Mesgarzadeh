<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;

final class SiteSettingsRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @return array<string, mixed>|null
     */
    public function get(string $key): ?array
    {
        $statement = $this->pdo->prepare('SELECT setting_value_json FROM site_settings WHERE setting_key = :key LIMIT 1');
        $statement->execute([':key' => $key]);
        $value = $statement->fetchColumn();
        if (!is_string($value)) {
            return null;
        }
        $decoded = json_decode($value, true);
        return is_array($decoded) ? $decoded : null;
    }

    /**
     * @param array<string, mixed> $value
     */
    public function put(string $key, array $value): void
    {
        $json = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $exists = $this->get($key) !== null;
        $now = gmdate('Y-m-d H:i:s');
        if ($exists) {
            $this->pdo->prepare('UPDATE site_settings SET setting_value_json = :value, updated_at = :updated_at WHERE setting_key = :key')
                ->execute([':value' => $json, ':updated_at' => $now, ':key' => $key]);
            return;
        }
        $this->pdo->prepare('INSERT INTO site_settings (setting_key, setting_value_json, created_at, updated_at) VALUES (:key, :value, :created_at, :updated_at)')
            ->execute([':key' => $key, ':value' => $json, ':created_at' => $now, ':updated_at' => $now]);
    }
}
