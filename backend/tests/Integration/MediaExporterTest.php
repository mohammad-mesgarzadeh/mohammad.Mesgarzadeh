<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Request;
use App\Repositories\CategoryRepository;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\TagRepository;
use App\Services\MediaStorage;
use App\Services\PostService;
use App\Services\StaticContentExporter;
use App\Services\StaticMediaExporter;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class MediaExporterTest extends TestCase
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
        }
    }

    public function testExporterCopiesOnlyPublishedReferencedMediaAndRewritesUrls(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $upload = $app->handle(Request::create(
            'POST',
            '/api/admin/media',
            ['Content-Type' => 'multipart/form-data; boundary=x', 'X-CSRF-Token' => $csrf],
            [],
            '',
            '127.0.0.1',
            ['files' => [$this->imageFile('jpeg'), $this->imageFile('png')]],
        ));
        $this->assertSame(201, $upload->status(), $upload->body());
        $items = $upload->jsonData()['data']['media'] ?? [];
        $publishedMedia = $items[0];
        $draftMedia = $items[1];

        $updated = $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/media/' . $publishedMedia['id'], [
            'alt_text' => 'تصویر جایگزین',
            'caption' => 'Static caption',
        ], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(200, $updated->status());

        $content = [
            'type' => 'doc',
            'content' => [
                ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Published article']]],
                ['type' => 'image', 'attrs' => [
                    'src' => $publishedMedia['variants']['medium']['url'],
                    'alt' => 'Inline image',
                    'mediaId' => $publishedMedia['id'],
                    'mediaToken' => $publishedMedia['publicToken'],
                    'width' => 640,
                    'height' => 480,
                ]],
                ['type' => 'image', 'attrs' => ['src' => 'https://cdn.example.test/external.jpg', 'alt' => 'External']],
            ],
        ];
        $published = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/posts', [
            'title' => 'Published with media',
            'slug' => 'published-with-media',
            'content' => $content,
            'coverImageUrl' => $publishedMedia['variants']['large']['url'],
            'status' => 'published',
        ], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(201, $published->status(), $published->body());

        $draft = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/posts', [
            'title' => 'Draft with unused media',
            'slug' => 'draft-with-unused-media',
            'content' => ['type' => 'doc', 'content' => [
                ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Draft']]],
                ['type' => 'image', 'attrs' => ['src' => $draftMedia['variants']['large']['url'], 'alt' => 'Draft image']],
            ]],
            'status' => 'draft',
        ], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(201, $draft->status(), $draft->body());

        $directory = sys_get_temp_dir() . '/mm-static-export-' . bin2hex(random_bytes(4));
        $output = $directory . '/blog.json';
        $this->temporaryFiles[] = $output;

        $config = TestDatabase::config();
        $mediaRepository = new MediaRepository($pdo);
        $storage = new MediaStorage($config);
        $service = new PostService(new PostRepository($pdo), new CategoryRepository($pdo), new TagRepository($pdo), new PostValidator(new EditorContentValidator()));
        $exporter = new StaticContentExporter($service, new StaticMediaExporter($mediaRepository, $storage));
        $exporter->writeToFile($output);

        $this->assertFileExists($output);
        $data = json_decode((string) file_get_contents($output), true, 512, JSON_THROW_ON_ERROR);
        $this->assertCount(1, $data['posts']);
        $exported = $data['posts'][0];
        $this->assertSame('media/' . $publishedMedia['publicToken'] . '/large.webp', $exported['coverImageUrl']);
        $this->assertSame('media/' . $publishedMedia['publicToken'] . '/medium.webp', $exported['content']['content'][1]['attrs']['src']);
        $this->assertSame('https://cdn.example.test/external.jpg', $exported['content']['content'][2]['attrs']['src']);
        $this->assertCount(1, $data['media']);
        $this->assertSame($publishedMedia['publicToken'], $data['media'][0]['token']);
        $this->assertSame('تصویر جایگزین', $data['media'][0]['altText']);
        $this->assertStringNotContainsString('/tmp', (string) json_encode($data));
        $this->assertStringNotContainsString('Draft with unused media', (string) file_get_contents($output));

        $tokenDirectory = $directory . '/media/' . $publishedMedia['publicToken'];
        $this->assertFileExists($tokenDirectory . '/thumb.webp');
        $this->assertFileExists($tokenDirectory . '/medium.webp');
        $this->assertFileExists($tokenDirectory . '/large.webp');
        $this->assertFileDoesNotExist($tokenDirectory . '/original.webp');
        $this->assertDirectoryDoesNotExist($directory . '/media/' . $draftMedia['publicToken']);
    }

    /**
     * @return array{name: string, tmp_name: string, error: int, size: int, type: string}
     */
    private function imageFile(string $type): array
    {
        $path = tempnam(sys_get_temp_dir(), 'mm-media-export-test-');
        if ($path === false) {
            $this->fail('Unable to create temporary image.');
        }
        $this->temporaryFiles[] = $path;
        $image = imagecreatetruecolor(900, 600);
        imagefill($image, 0, 0, imagecolorallocate($image, 200, 60, 60));
        if ($type === 'png') {
            imagepng($image, $path);
            $name = 'graphic.png';
            $mime = 'image/png';
        } else {
            imagejpeg($image, $path, 85);
            $name = 'photo.jpg';
            $mime = 'image/jpeg';
        }
        imagedestroy($image);
        return [
            'name' => $name,
            'tmp_name' => $path,
            'error' => UPLOAD_ERR_OK,
            'size' => (int) filesize($path),
            'type' => $mime,
        ];
    }
}
