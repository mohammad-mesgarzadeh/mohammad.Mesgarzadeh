#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;
use App\Repositories\CategoryRepository;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\TagRepository;
use App\Services\MediaStorage;
use App\Services\PostService;
use App\Services\StaticContentExporter;
use App\Services\StaticMediaExporter;
use App\Support\Env;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;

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
    $options = getopt('', ['output::']);
    $output = null;
    if (is_array($options) && isset($options['output']) && is_string($options['output']) && trim($options['output']) !== '') {
        $output = trim($options['output']);
    }
    if ($output === null) {
        $configured = Env::get('BLOG_EXPORT_PATH');
        $output = is_string($configured) && trim($configured) !== ''
            ? trim($configured)
            : dirname($backendRoot) . '/src/data/generated/blog.json';
    }

    $pdo = (new Database($config))->connection();
    $posts = new PostRepository($pdo);
    $categories = new CategoryRepository($pdo);
    $tags = new TagRepository($pdo);
    $validator = new PostValidator(new EditorContentValidator());
    $service = new PostService($posts, $categories, $tags, $validator);
    $mediaExporter = new StaticMediaExporter(new MediaRepository($pdo), new MediaStorage($config));
    $exporter = new StaticContentExporter($service, $mediaExporter);
    $mediaDirectory = null;
    $options = getopt('', ['output::', 'media-dir::']);
    if (is_array($options) && isset($options['media-dir']) && is_string($options['media-dir']) && trim($options['media-dir']) !== '') {
        $mediaDirectory = trim($options['media-dir']);
    }
    $exporter->writeToFile($output, $mediaDirectory);

    $postsCount = count($service->exportPublished());
    echo "Exported {$postsCount} published article(s) to {$output}.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, 'Static export failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
