#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;
use App\Services\BaselineContentImporter;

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
    $manifestPath = $backendRoot . '/database/seed/portfolio-baseline.json';
    $options = getopt('', ['manifest::']);
    if (is_array($options) && isset($options['manifest']) && is_string($options['manifest']) && trim($options['manifest']) !== '') {
        $manifestPath = trim($options['manifest']);
    }
    if (!is_file($manifestPath)) {
        throw new RuntimeException('Baseline manifest not found.');
    }
    $manifest = json_decode((string) file_get_contents($manifestPath), true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($manifest)) {
        throw new RuntimeException('Baseline manifest is invalid.');
    }
    $config = Config::fromEnvironment($backendRoot);
    $pdo = (new Database($config))->connection();
    $result = (new BaselineContentImporter($pdo))->import($manifest);
    fwrite(STDOUT, json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . PHP_EOL);
} catch (Throwable $exception) {
    fwrite(STDERR, 'Baseline import failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
