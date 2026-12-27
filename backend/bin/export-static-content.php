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
use App\Repositories\SiteProfileRepository;
use App\Repositories\SiteSettingsRepository;
use App\Repositories\SkillRepository;
use App\Repositories\TagRepository;
use App\Repositories\TranslationRepository;
use App\Services\MediaStorage;
use App\Services\PortfolioService;
use App\Services\PostService;
use App\Services\ProfileService;
use App\Services\SettingsService;
use App\Services\StaticContentExporter;
use App\Services\StaticMediaExporter;
use App\Services\TranslationService;
use App\Support\FrontendExportPaths;
use App\Validators\ProfileValidator;
use App\Validators\SettingsValidator;
use App\Validators\SocialLinksValidator;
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
    $frontendRoot = FrontendExportPaths::frontendRoot($backendRoot);
    if ($output === null) {
        $configured = Env::get('BLOG_EXPORT_PATH');
        $output = is_string($configured) && trim($configured) !== ''
            ? trim($configured)
            : $frontendRoot . '/src/data/generated/blog.json';
    }
    $output = FrontendExportPaths::ensureWithin($frontendRoot, $output);

    $pdo = (new Database($config))->connection();
    $translations = new TranslationService(new TranslationRepository($pdo), $pdo);
    $posts = new PostRepository($pdo);
    $categories = new CategoryRepository($pdo);
    $tags = new TagRepository($pdo);
    $validator = new PostValidator(new EditorContentValidator());
    $service = new PostService($posts, $categories, $tags, $validator, $translations);
    $portfolio = new PortfolioService(
        new ProjectRepository($pdo),
        new ServiceRepository($pdo),
        new SkillRepository($pdo),
        new ExperienceRepository($pdo),
        $translations,
    );
    $mediaExporter = new StaticMediaExporter(new MediaRepository($pdo), new MediaStorage($config));
    $profileRepository = new SiteProfileRepository($pdo);
    $settingsRepository = new SiteSettingsRepository($pdo);
    $mediaRepository = new MediaRepository($pdo);
    $profileService = new ProfileService($profileRepository, $settingsRepository, $mediaRepository, new ProfileValidator(new SocialLinksValidator()), $translations);
    $settingsService = new SettingsService($settingsRepository, $profileRepository, $mediaRepository, new SettingsValidator(new SocialLinksValidator()), $translations);
    $exporter = new StaticContentExporter($service, $mediaExporter, $portfolio, $profileService, $settingsService, $translations);
    $mediaDirectory = null;
    $options = getopt('', ['output::', 'media-dir::', 'portfolio-output::', 'site-output::', 'public-dir::']);
    if (is_array($options) && isset($options['media-dir']) && is_string($options['media-dir']) && trim($options['media-dir']) !== '') {
        $mediaDirectory = trim($options['media-dir']);
    }
    $portfolioOutput = FrontendExportPaths::ensureWithin($frontendRoot, dirname($output) . '/portfolio.json');
    if (is_array($options) && isset($options['portfolio-output']) && is_string($options['portfolio-output']) && trim($options['portfolio-output']) !== '') {
        $portfolioOutput = FrontendExportPaths::ensureWithin($frontendRoot, trim($options['portfolio-output']));
    }
    $siteOutput = FrontendExportPaths::ensureWithin($frontendRoot, dirname($output) . '/site.json');
    if (is_array($options) && isset($options['site-output']) && is_string($options['site-output']) && trim($options['site-output']) !== '') {
        $siteOutput = FrontendExportPaths::ensureWithin($frontendRoot, trim($options['site-output']));
    }
    if ($mediaDirectory !== null) {
        $mediaDirectory = FrontendExportPaths::ensureWithin($frontendRoot, $mediaDirectory);
    }
    $exporter->writeCombined($output, $portfolioOutput, $mediaDirectory, $siteOutput);
    $publicDir = FrontendExportPaths::publicDir($backendRoot);
    if (is_array($options) && isset($options['public-dir']) && is_string($options['public-dir']) && trim($options['public-dir']) !== '') {
        $publicDir = FrontendExportPaths::ensureWithin($frontendRoot, trim($options['public-dir']));
    }
    $exporter->writeSiteMeta($publicDir);

    $postsCount = count($service->exportPublished());
    echo "Exported {$postsCount} published article(s) to {$output}, portfolio content to {$portfolioOutput}, and site settings to {$siteOutput}.\n";
} catch (Throwable $exception) {
    fwrite(STDERR, 'Static export failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}
