<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Repositories\CategoryRepository;
use App\Repositories\PostRepository;
use App\Repositories\TagRepository;
use App\Services\PostService;
use App\Services\StaticContentExporter;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class StaticContentExporterTest extends TestCase
{
    /** @var list<string> */
    private array $temporaryFiles = [];

    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    protected function tearDown(): void
    {
        foreach ($this->temporaryFiles as $file) {
            if (is_file($file)) {
                @unlink($file);
            }
            $directory = dirname($file);
            if (is_dir($directory) && count(scandir($directory) ?: []) === 2) {
                @rmdir($directory);
            }
        }
    }

    public function testExportIncludesOnlyPublishedPublicFields(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'Engineering', 'slug' => 'engineering']);
        $categoryId = $category->jsonData()['data']['category']['id'] ?? 0;
        $tag = $this->adminJson($app, 'POST', '/api/admin/tags', ['name' => 'Laravel', 'slug' => 'laravel']);
        $tagId = $tag->jsonData()['data']['tag']['id'] ?? 0;

        foreach ([
            ['Published article', 'published-article', 'published'],
            ['Draft article', 'draft-article', 'draft'],
            ['Archived article', 'archived-article', 'archived'],
        ] as [$title, $slug, $status]) {
            $response = $this->adminJson($app, 'POST', '/api/admin/posts', [
                'title' => $title,
                'slug' => $slug,
                'excerpt' => 'Excerpt',
                'content' => $this->doc('Body text'),
                'categoryId' => $categoryId,
                'tagIds' => [$tagId],
                'metaTitle' => 'Meta title',
                'metaDescription' => 'Meta description',
                'status' => $status,
            ]);
            $this->assertSame(201, $response->status());
        }

        $exporter = new StaticContentExporter($this->postService($pdo));
        $payload = $exporter->export();

        $this->assertSame(1, $payload['schemaVersion']);
        $this->assertCount(1, $payload['posts']);
        $post = $payload['posts'][0];
        $this->assertSame('published-article', $post['slug']);
        $this->assertSame('Published article', $post['title']);
        $this->assertSame('engineering', $post['category']['slug'] ?? null);
        $this->assertSame('laravel', $post['tags'][0]['slug'] ?? null);
        $this->assertArrayHasKey('content', $post);
        $this->assertArrayNotHasKey('status', $post);
        $this->assertArrayNotHasKey('id', $post);
        $this->assertArrayNotHasKey('createdAt', $post);

        $this->assertSame([['name' => 'Engineering', 'slug' => 'engineering']], $payload['categories']);
        $this->assertSame([['name' => 'Laravel', 'slug' => 'laravel']], $payload['tags']);

        $encoded = json_encode($payload, JSON_THROW_ON_ERROR);
        $this->assertStringNotContainsString('admin@example.test', $encoded);
        $this->assertStringNotContainsString('password_hash', $encoded);
        $this->assertStringNotContainsString('Draft article', $encoded);
        $this->assertStringNotContainsString('Archived article', $encoded);
    }

    public function testExportWritesValidJsonAtomically(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $this->adminJson($app, 'POST', '/api/admin/posts', [
            'title' => 'Static export',
            'slug' => 'static-export',
            'content' => $this->doc('Exported body'),
            'status' => 'published',
        ]);

        $directory = sys_get_temp_dir() . '/blog-export-' . bin2hex(random_bytes(4));
        $path = $directory . '/blog.json';
        $this->temporaryFiles[] = $path;

        $exporter = new StaticContentExporter($this->postService($pdo));
        $exporter->writeToFile($path);

        $this->assertFileExists($path);
        $raw = (string) file_get_contents($path);
        $decoded = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        $this->assertSame('static-export', $decoded['posts'][0]['slug'] ?? null);
        $this->assertStringNotContainsString('.blog-export-', implode(' ', scandir($directory) ?: []));

        $exporter->writeToFile($path);
        $again = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $this->assertCount(1, $again['posts']);
    }

    private function postService(\PDO $pdo): PostService
    {
        return new PostService(
            new PostRepository($pdo),
            new CategoryRepository($pdo),
            new TagRepository($pdo),
            new PostValidator(new EditorContentValidator()),
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function doc(string $text): array
    {
        return [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => $text]],
            ]],
        ];
    }

    /**
     * @param array<string, mixed> $payload
     */
    private function adminJson(Application $app, string $method, string $path, array $payload): \App\Core\Response
    {
        $token = TestDatabase::csrfToken($app);

        return $app->handle(TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]));
    }
}
