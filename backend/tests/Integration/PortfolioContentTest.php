<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\CategoryRepository;
use App\Repositories\ExperienceRepository;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\ServiceRepository;
use App\Repositories\SkillRepository;
use App\Repositories\TagRepository;
use App\Services\BaselineContentImporter;
use App\Services\MediaStorage;
use App\Services\PortfolioService;
use App\Services\PostService;
use App\Services\StaticContentExporter;
use App\Services\StaticMediaExporter;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class PortfolioContentTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testBaselineImportIsIdempotentAndPreservesEdits(): void
    {
        $pdo = TestDatabase::pdo();
        $manifest = json_decode((string) file_get_contents(dirname(__DIR__, 2) . '/database/seed/portfolio-baseline.json'), true, 512, JSON_THROW_ON_ERROR);
        $importer = new BaselineContentImporter($pdo);
        $first = $importer->import($manifest);
        $this->assertSame('imported', $first['status']);
        $this->assertSame(3, $first['created']['projectCategories']);
        $this->assertSame(8, $first['created']['projects']);
        $this->assertSame(3, $first['created']['services']);
        $this->assertSame(3, $first['created']['skillCategories']);
        $this->assertSame(12, $first['created']['skills']);
        $this->assertSame(0, $first['created']['experiences']);

        $this->assertSame(8, (int) $pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn());
        $this->assertSame(1, (int) $pdo->query("SELECT COUNT(*) FROM content_imports WHERE import_key = 'portfolio-baseline-v1'")->fetchColumn());

        $pdo->exec("UPDATE projects SET title = 'Admin edited title' WHERE slug = 'taskflow'");
        $second = $importer->import($manifest);
        $this->assertSame('skipped', $second['status']);
        $this->assertSame('Admin edited title', (string) $pdo->query("SELECT title FROM projects WHERE slug = 'taskflow'")->fetchColumn());
        $this->assertSame(8, (int) $pdo->query('SELECT COUNT(*) FROM projects')->fetchColumn());

        $project = $pdo->query("SELECT * FROM projects WHERE slug = 'vesta-online-fashion-store'")->fetch();
        $this->assertSame('https://mohammad-mesgarzadeh.github.io/online-shop/', $project['live_url']);
        $this->assertSame('published', $project['status']);
        $this->assertSame(1, (int) $pdo->query("SELECT COUNT(*) FROM services WHERE id = 'website-development'")->fetchColumn());
    }

    public function testStaticPortfolioExportFiltersPrivateContentAndCopiesReferencedMedia(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/project-categories', ['id' => 'applications', 'label' => 'Applications', 'shortLabel' => 'Apps']);
        $this->assertSame(201, $category->status());
        $category2 = $this->adminJson($app, 'POST', '/api/admin/project-categories', ['id' => 'tools', 'label' => 'Tools', 'shortLabel' => 'Tools']);
        $this->assertSame(201, $category2->status());

        $token = str_repeat('e', 32);
        $this->insertMediaWithFiles($pdo, $token);
        $publishedProject = $this->adminJson($app, 'POST', '/api/admin/projects', [
            'title' => 'Published Project',
            'slug' => 'published-project',
            'shortDescription' => 'Public summary',
            'categoryId' => 'applications',
            'features' => ['Public feature'],
            'technologies' => ['React'],
            'liveUrl' => 'https://example.test/published',
            'coverImageUrl' => '/media/' . $token . '/large',
            'imageAlt' => 'Public cover',
            'accent' => 'navy',
            'featured' => true,
            'status' => 'published',
        ]);
        $this->assertSame(201, $publishedProject->status(), $publishedProject->body());
        $draftProject = $this->adminJson($app, 'POST', '/api/admin/projects', [
            'title' => 'Draft Private Project',
            'slug' => 'draft-private-project',
            'shortDescription' => 'Draft summary',
            'categoryId' => 'tools',
            'features' => ['Draft feature'],
            'technologies' => ['React'],
            'githubUrl' => 'https://github.com/example/draft',
            'accent' => 'forest',
            'status' => 'draft',
        ]);
        $this->assertSame(201, $draftProject->status());

        $activeService = $this->adminJson($app, 'POST', '/api/admin/services', [
            'id' => 'website-development', 'number' => '01', 'title' => 'Website Development',
            'summary' => 'Public service', 'deliverables' => ['Layouts'], 'isActive' => true,
        ]);
        $this->assertSame(201, $activeService->status());
        $inactiveService = $this->adminJson($app, 'POST', '/api/admin/services', [
            'id' => 'inactive-service', 'number' => '02', 'title' => 'Inactive Service', 'summary' => 'Private', 'isActive' => false,
        ]);
        $this->assertSame(201, $inactiveService->status());

        $skillCategory = $this->adminJson($app, 'POST', '/api/admin/skill-categories', ['id' => 'frameworks-styling', 'title' => 'Frameworks & Styling', 'description' => 'Tools']);
        $this->assertSame(201, $skillCategory->status());
        $activeSkill = $this->adminJson($app, 'POST', '/api/admin/skills', ['name' => 'React', 'slug' => 'react', 'categoryId' => 'frameworks-styling', 'icon' => 'skills/react-original.svg', 'isActive' => true, 'featured' => true]);
        $this->assertSame(201, $activeSkill->status());
        $inactiveSkill = $this->adminJson($app, 'POST', '/api/admin/skills', ['name' => 'Hidden Skill', 'slug' => 'hidden-skill', 'categoryId' => 'frameworks-styling', 'isActive' => false]);
        $this->assertSame(201, $inactiveSkill->status());

        $publishedExperience = $this->adminJson($app, 'POST', '/api/admin/experiences', [
            'positionTitle' => 'Frontend Developer', 'organization' => 'Example Studio', 'startDate' => '2024-01-01',
            'isCurrent' => true, 'technologies' => ['React'], 'status' => 'published',
        ]);
        $this->assertSame(201, $publishedExperience->status());
        $draftExperience = $this->adminJson($app, 'POST', '/api/admin/experiences', [
            'positionTitle' => 'Draft Role', 'organization' => 'Private Org', 'startDate' => '2024-01-01', 'endDate' => '2024-02-01', 'status' => 'draft',
        ]);
        $this->assertSame(201, $draftExperience->status());

        $directory = sys_get_temp_dir() . '/mm-portfolio-export-' . bin2hex(random_bytes(4));
        $blogPath = $directory . '/blog.json';
        $portfolioPath = $directory . '/portfolio.json';
        $config = TestDatabase::config();
        $storage = new MediaStorage($config);
        $mediaRepository = new MediaRepository($pdo);
        $service = new PostService(new PostRepository($pdo), new CategoryRepository($pdo), new TagRepository($pdo), new PostValidator(new EditorContentValidator()));
        $portfolio = new PortfolioService(new ProjectRepository($pdo), new ServiceRepository($pdo), new SkillRepository($pdo), new ExperienceRepository($pdo));
        $exporter = new StaticContentExporter($service, new StaticMediaExporter($mediaRepository, $storage), $portfolio);
        $exporter->writeCombined($blogPath, $portfolioPath);

        $this->assertFileExists($blogPath);
        $this->assertFileExists($portfolioPath);
        $data = json_decode((string) file_get_contents($portfolioPath), true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame(1, $data['schemaVersion']);
        $this->assertNotEmpty($data['generatedAt']);
        $this->assertCount(1, $data['projects']);
        $this->assertSame('Published Project', $data['projects'][0]['title']);
        $this->assertStringNotContainsString('Draft Private Project', (string) file_get_contents($portfolioPath));
        $this->assertStringNotContainsString('Inactive Service', (string) file_get_contents($portfolioPath));
        $this->assertStringNotContainsString('Hidden Skill', (string) file_get_contents($portfolioPath));
        $this->assertStringNotContainsString('Draft Role', (string) file_get_contents($portfolioPath));
        $this->assertStringNotContainsString('isImported', (string) file_get_contents($portfolioPath));
        $this->assertSame('media/' . $token . '/large.webp', $data['projects'][0]['image']);
        $this->assertSame('media/' . $token . '/large.webp', $data['projects'][0]['coverImageUrl'] ?? 'media/' . $token . '/large.webp');
        $this->assertCount(2, $data['projectCategories']);
        $this->assertCount(1, $data['services']);
        $this->assertSame('website-development', $data['services'][0]['id']);
        $this->assertArrayNotHasKey('isActive', $data['services'][0]);
        $this->assertCount(1, $data['skillGroups']);
        $this->assertSame('React', $data['skillGroups'][0]['skills'][0]['name']);
        $this->assertCount(1, $data['experiences']);
        $this->assertSame('Frontend Developer', $data['experiences'][0]['positionTitle']);
        $this->assertArrayNotHasKey('status', $data['experiences'][0]);
        $this->assertCount(1, $data['media']);
        $this->assertFileExists($directory . '/media/' . $token . '/large.webp');
        $this->assertFileDoesNotExist($directory . '/media/' . $token . '/original.webp');

        $blogData = json_decode((string) file_get_contents($blogPath), true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame([], $blogData['posts']);
        $this->assertArrayHasKey('media', $blogData);
    }

    public function testDashboardReportsRealPortfolioContentStatistics(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $this->adminJson($app, 'POST', '/api/admin/project-categories', ['id' => 'tools', 'label' => 'Tools', 'shortLabel' => 'Tools']);
        $this->adminJson($app, 'POST', '/api/admin/projects', ['title' => 'Published A', 'slug' => 'published-a', 'shortDescription' => 'Summary', 'categoryId' => 'tools', 'liveUrl' => 'https://example.test', 'status' => 'published']);
        $this->adminJson($app, 'POST', '/api/admin/projects', ['title' => 'Draft B', 'slug' => 'draft-b', 'shortDescription' => 'Summary', 'categoryId' => 'tools', 'liveUrl' => 'https://example.test', 'status' => 'draft']);
        $this->adminJson($app, 'POST', '/api/admin/services', ['id' => 'website-development', 'title' => 'Website Development', 'summary' => 'Summary', 'isActive' => true]);
        $this->adminJson($app, 'POST', '/api/admin/skills', ['name' => 'React', 'slug' => 'react', 'categoryId' => 'missing', 'isActive' => true]);
        $this->adminJson($app, 'POST', '/api/admin/experiences', ['positionTitle' => 'Role', 'organization' => 'Org', 'startDate' => '2024-01-01', 'isCurrent' => true, 'status' => 'published']);

        $response = $app->handle(Request::create('GET', '/api/admin/dashboard'));
        $this->assertSame(200, $response->status());
        $content = $response->jsonData()['data']['content'] ?? [];
        $this->assertSame(2, $content['projects']['total'] ?? null);
        $this->assertSame(1, $content['projects']['published'] ?? null);
        $this->assertSame(1, $content['projects']['draft'] ?? null);
        $this->assertSame(1, $content['services']['active'] ?? null);
        $this->assertSame(0, $content['skills']['total'] ?? null);
        $this->assertSame(1, $content['experiences']['total'] ?? null);
        $this->assertNotEmpty($content['latestUpdates'] ?? []);
    }

    private function insertMediaWithFiles($pdo, string $token): int
    {
        $config = TestDatabase::config();
        $storage = new MediaStorage($config);
        foreach (['thumb', 'medium', 'large'] as $variant) {
            $storage->write($token, $variant, 'fake-webp-' . $variant);
        }
        $storage->write($token, 'original', 'fake-original');
        $now = gmdate('Y-m-d H:i:s');
        $statement = $pdo->prepare(
            'INSERT INTO media (public_token, original_filename, storage_key, mime_type, file_extension, file_size, width, height, alt_text, caption, checksum, variants_json, created_at, updated_at)
             VALUES (:token, :filename, :key, :mime, :ext, :size, :width, :height, NULL, NULL, :checksum, :variants, :created_at, :updated_at)',
        );
        $statement->execute([
            ':token' => $token,
            ':filename' => 'cover.jpg',
            ':key' => $token,
            ':mime' => 'image/jpeg',
            ':ext' => 'jpg',
            ':size' => 1000,
            ':width' => 1200,
            ':height' => 800,
            ':checksum' => str_repeat('f', 64),
            ':variants' => json_encode([
                'thumb' => ['width' => 320, 'height' => 213, 'bytes' => 10],
                'medium' => ['width' => 640, 'height' => 427, 'bytes' => 20],
                'large' => ['width' => 1200, 'height' => 800, 'bytes' => 30],
            ]),
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);
        return (int) $pdo->lastInsertId();
    }

    /**
     * @param array<string, mixed> $payload
     */
    private function adminJson(Application $app, string $method, string $path, array $payload = []): Response
    {
        $token = TestDatabase::csrfToken($app);
        return $app->handle(TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]));
    }
}
