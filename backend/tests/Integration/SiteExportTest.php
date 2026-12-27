<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Response;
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
use App\Services\MediaStorage;
use App\Services\PortfolioService;
use App\Services\PostService;
use App\Services\ProfileService;
use App\Services\SettingsService;
use App\Services\StaticContentExporter;
use App\Services\StaticMediaExporter;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;
use App\Validators\ProfileValidator;
use App\Validators\SettingsValidator;
use App\Validators\SocialLinksValidator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class SiteExportTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testSiteExportAndSitemapRobotsRespectPrivacyAndIndexing(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $this->admin($app, 'PUT', '/api/admin/profile', [
            'fullName' => 'Mohammad Mesgarzadeh',
            'professionalTitle' => 'Frontend Developer',
            'shortBio' => 'Export privacy test bio',
            'publicEmail' => 'public@example.test',
            'resumeUrl' => 'https://example.test/resume.pdf',
            'socialLinks' => [['platform' => 'github', 'label' => 'GitHub', 'url' => 'https://github.com/mohammad-mesgarzadeh']],
        ]);
        $this->admin($app, 'PUT', '/api/admin/settings', [
            'websiteName' => 'Export Site',
            'websiteDescription' => 'Export description',
            'footerDescription' => 'Export footer',
            'footerLinks' => [['label' => 'Projects', 'url' => '/projects']],
            'publicContactEmail' => 'hello@example.test',
            'socialLinks' => [['platform' => 'github', 'label' => 'GitHub', 'url' => 'https://github.com/mohammad-mesgarzadeh']],
        ]);
        $this->admin($app, 'PUT', '/api/admin/settings/seo', [
            'defaultTitle' => 'Export Site — Title',
            'defaultDescription' => 'Export SEO description',
            'ogSiteName' => 'Export Site',
            'twitterCard' => 'summary_large_image',
            'canonicalOrigin' => 'https://example.test/base',
            'indexable' => true,
        ]);

        $this->admin($app, 'POST', '/api/admin/project-categories', ['id' => 'tools', 'label' => 'Tools', 'shortLabel' => 'Tools']);
        $this->admin($app, 'POST', '/api/admin/projects', [
            'title' => 'Published Export Project', 'slug' => 'published-export-project', 'shortDescription' => 'Public project',
            'categoryId' => 'tools', 'technologies' => ['React'], 'liveUrl' => 'https://example.test/project', 'status' => 'published',
        ]);
        $this->admin($app, 'POST', '/api/admin/projects', [
            'title' => 'Draft Export Project', 'slug' => 'draft-export-project', 'shortDescription' => 'Private project',
            'categoryId' => 'tools', 'technologies' => ['React'], 'liveUrl' => 'https://example.test/draft', 'status' => 'draft',
        ]);
        $this->admin($app, 'POST', '/api/admin/posts', [
            'title' => 'Published Export Article', 'slug' => 'published-export-article',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Body']]]]],
            'status' => 'published',
        ]);
        $this->admin($app, 'POST', '/api/admin/posts', [
            'title' => 'Draft Export Article', 'slug' => 'draft-export-article',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Body']]]]],
            'status' => 'draft',
        ]);

        $directory = sys_get_temp_dir() . '/mm-site-export-' . bin2hex(random_bytes(4));
        $blogPath = $directory . '/blog.json';
        $portfolioPath = $directory . '/portfolio.json';
        $sitePath = $directory . '/site.json';
        $publicDir = $directory . '/public';
        $config = TestDatabase::config();
        $mediaRepo = new MediaRepository($pdo);
        $profileRepo = new SiteProfileRepository($pdo);
        $settingsRepo = new SiteSettingsRepository($pdo);
        $profileService = new ProfileService($profileRepo, $settingsRepo, $mediaRepo, new ProfileValidator(new SocialLinksValidator()));
        $settingsService = new SettingsService($settingsRepo, $profileRepo, $mediaRepo, new SettingsValidator(new SocialLinksValidator()));
        $postService = new PostService(new PostRepository($pdo), new CategoryRepository($pdo), new TagRepository($pdo), new PostValidator(new EditorContentValidator()));
        $portfolio = new PortfolioService(new ProjectRepository($pdo), new ServiceRepository($pdo), new SkillRepository($pdo), new ExperienceRepository($pdo));
        $exporter = new StaticContentExporter($postService, new StaticMediaExporter($mediaRepo, new MediaStorage($config)), $portfolio, $profileService, $settingsService);
        $exporter->writeCombined($blogPath, $portfolioPath, $directory . '/media', $sitePath);
        $exporter->writeSiteMeta($publicDir);

        $this->assertFileExists($sitePath);
        $siteRaw = (string) file_get_contents($sitePath);
        $site = json_decode($siteRaw, true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame('Export privacy test bio', $site['profile']['shortBio'] ?? null);
        $this->assertSame('Export Site', $site['identity']['websiteName'] ?? null);
        $this->assertSame('Export Site — Title', $site['seo']['defaultTitle'] ?? null);
        $this->assertTrue($site['seo']['indexable'] ?? null);
        $this->assertSame('github', $site['socialLinks'][0]['platform'] ?? null);
        $this->assertStringNotContainsString('admin@example.test', $siteRaw);
        $this->assertStringNotContainsString('password', $siteRaw);
        $this->assertStringNotContainsString('avatarMediaId', $siteRaw);
        $this->assertStringNotContainsString('faviconMediaId', $siteRaw);
        $this->assertStringNotContainsString('ogImageMediaId', $siteRaw);
        $this->assertStringNotContainsString('/var/www', $siteRaw);

        $sitemap = (string) file_get_contents($publicDir . '/sitemap.xml');
        $this->assertStringContainsString('https://example.test/base/', $sitemap);
        $this->assertStringContainsString('https://example.test/base/projects', $sitemap);
        $this->assertStringContainsString('https://example.test/base/projects/published-export-project', $sitemap);
        $this->assertStringContainsString('https://example.test/base/blog/published-export-article', $sitemap);
        $this->assertStringNotContainsString('draft-export-project', $sitemap);
        $this->assertStringNotContainsString('draft-export-article', $sitemap);
        $this->assertStringNotContainsString('/admin', $sitemap);
        $robots = (string) file_get_contents($publicDir . '/robots.txt');
        $this->assertStringContainsString('Allow: /', $robots);
        $this->assertStringContainsString('Sitemap: https://example.test/base/sitemap.xml', $robots);

        $this->admin($app, 'PUT', '/api/admin/settings/seo', [
            'defaultTitle' => 'Export Site — Title',
            'defaultDescription' => 'Export SEO description',
            'ogSiteName' => 'Export Site',
            'twitterCard' => 'summary_large_image',
            'canonicalOrigin' => 'https://example.test/base',
            'indexable' => false,
        ]);
        $exporter->writeSiteMeta($publicDir);
        $robotsNoindex = (string) file_get_contents($publicDir . '/robots.txt');
        $this->assertStringContainsString('Disallow: /', $robotsNoindex);
    }

    /**
     * @param array<string, mixed> $payload
     */
    private function admin(Application $app, string $method, string $path, array $payload): Response
    {
        $token = TestDatabase::csrfToken($app);
        return $app->handle(TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]));
    }
}
