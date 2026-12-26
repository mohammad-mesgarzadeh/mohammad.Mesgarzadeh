#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit(1);
}

$backendRoot = dirname(__DIR__);
$autoload = $backendRoot . '/vendor/autoload.php';
if (!is_file($autoload)) {
    fwrite(STDERR, "Dependencies are not installed. Run `composer install` in backend/ first.\n");
    exit(1);
}

require $autoload;

try {
    $config = Config::fromEnvironment($backendRoot);
    $pdo = (new Database($config))->connection();

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            migration VARCHAR(191) NOT NULL,
            applied_at DATETIME NOT NULL,
            PRIMARY KEY (migration)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
    );

    $files = glob($backendRoot . '/database/migrations/*.sql');
    if ($files === false) {
        $files = [];
    }
    sort($files);

    $check = $pdo->prepare('SELECT 1 FROM schema_migrations WHERE migration = :migration LIMIT 1');
    $record = $pdo->prepare('INSERT INTO schema_migrations (migration, applied_at) VALUES (:migration, :applied_at)');
    $appliedCount = 0;

    foreach ($files as $file) {
        $name = basename($file);
        $check->execute([':migration' => $name]);
        if ($check->fetchColumn() !== false) {
            echo "skip {$name} (already applied)\n";
            continue;
        }

        $sql = file_get_contents($file);
        if ($sql === false || trim($sql) === '') {
            throw new RuntimeException("Migration file is unreadable or empty: {$name}");
        }

        $pdo->exec($sql);
        $record->execute([
            ':migration' => $name,
            ':applied_at' => gmdate('Y-m-d H:i:s'),
        ]);
        echo "applied {$name}\n";
        $appliedCount++;
    }

    echo "Migrations complete. Applied: {$appliedCount}\n";
} catch (Throwable $exception) {
    fwrite(STDERR, 'Migration failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
