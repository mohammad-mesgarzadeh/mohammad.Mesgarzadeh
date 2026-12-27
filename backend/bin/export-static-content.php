#!/usr/bin/env php
<?php

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;
use App\Repositories\CategoryRepository;
use App\Repositories\ExperienceRepository;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\ServiceRepository;
use App\Repositories\SkillRepository;
use App\Repositories\TagRepository;
use App\Services\MediaStorage;
use App\Services\PortfolioService;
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
    $portfolio = new PortfolioService(
        new ProjectRepository($pdo),
        new ServiceRepository($pdo),
        new SkillRepository($pdo),
        new ExperienceRepository($pdo),
    );
    $mediaExporter = new StaticMediaExporter(new MediaRepository($pdo), new MediaStorage($config));
    $exporter = new StaticContentExporter($service, $mediaExporter, $portfolio);
    $mediaDirectory = null;
    $options = getopt('', ['output::', 'media-dir::', 'portfolio-output::']);
    if (is_array($options) && isset($options['media-dir']) && is_string($options['media-dir']) && trim($options['media-dir']) !== '') {
        $mediaDirectory = trim($options['media-dir']);
    }
    $portfolioOutput = dirname($output) . '/portfolio.json';
    if (is_array($options) && isset($options['portfolio-output']) && is_string($options['portfolio-output']) && trim($options['portfolio-output']) !== '') {
        $portfolioOutput = trim($options['portfolio-output']);
    }
    $exporter->writeCombined($output, $portfolioOutput, $mediaDirectory);

    $postsCount = count($service->exportPublished());
    echo "Exported {$postsCount} published article(s) to {$output} and portfolio content to {$portfolioOutput}.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, 'Static export failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
