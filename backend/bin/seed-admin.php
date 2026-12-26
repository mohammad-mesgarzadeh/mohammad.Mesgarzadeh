#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;
use App\Repositories\AdminRepository;
use App\Support\Env;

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

    $name = trim((string) Env::get('ADMIN_NAME', ''));
    $email = strtolower(trim((string) Env::get('ADMIN_EMAIL', '')));
    $password = (string) Env::get('ADMIN_PASSWORD', '');

    $errors = [];
    $nameLength = mb_strlen($name, 'UTF-8');
    if ($nameLength < 2 || $nameLength > 120) {
        $errors[] = 'ADMIN_NAME must be between 2 and 120 characters.';
    }
    if ($email === '' || strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
        $errors[] = 'ADMIN_EMAIL must be a valid email address.';
    }
    if (strlen($password) < 12) {
        $errors[] = 'ADMIN_PASSWORD must be at least 12 characters.';
    }

    if ($errors !== []) {
        foreach ($errors as $error) {
            fwrite(STDERR, $error . PHP_EOL);
        }
        exit(1);
    }

    $pdo = (new Database($config))->connection();
    $repository = new AdminRepository($pdo);

    if ($repository->existsByEmail($email)) {
        echo "Administrator with email {$email} already exists. No changes made.\n";
        exit(0);
    }

    $id = $repository->create($name, $email, password_hash($password, PASSWORD_DEFAULT));
    echo "Administrator created: #{$id} ({$email}). Password was not logged.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, 'Admin provisioning failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
