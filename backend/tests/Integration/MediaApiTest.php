<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class MediaApiTest extends TestCase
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

    public function testMediaEndpointsRequireAuthentication(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/media'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/media/1'))->status());
        $this->assertSame(401, $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/media/1', ['alt_text' => 'x']))->status());
        $this->assertSame(401, $app->handle(TestDatabase::jsonRequest('DELETE', '/api/admin/media/1', []))->status());
        $this->assertSame(401, $app->handle($this->uploadRequest([$this->imageFile('jpeg')], null))->status());
    }

    public function testUploadRequiresCsrf(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $missing = $app->handle($this->uploadRequest([$this->imageFile('jpeg')], null));
        $this->assertSame(403, $missing->status());

        $invalid = $app->handle($this->uploadRequest([$this->imageFile('jpeg')], 'not-a-valid-token'));
        $this->assertSame(403, $invalid->status());
        $this->assertSame(0, (int) $pdo->query('SELECT COUNT(*) FROM media')->fetchColumn());
    }

    public function testUploadsJpegPngAndWebpWithOptimizedVariants(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        foreach (['jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'] as $type => $mime) {
            $response = $app->handle($this->uploadRequest([$this->imageFile($type)], $csrf));
            $this->assertSame(201, $response->status(), $response->body());
            $media = $response->jsonData()['data']['media'][0] ?? [];
            $this->assertSame($mime, $media['mimeType'] ?? null);
            $this->assertSame(800, $media['width'] ?? null);
            $this->assertSame(600, $media['height'] ?? null);
            $this->assertSame(320, $media['variants']['thumb']['width'] ?? null);
            $this->assertSame(240, $media['variants']['thumb']['height'] ?? null);
            $this->assertSame(640, $media['variants']['medium']['width'] ?? null);
            $this->assertSame(800, $media['variants']['large']['width'] ?? null);
            $this->assertSame(600, $media['variants']['large']['height'] ?? null);
            $this->assertStringMatchesFormat('/media/%s/thumb', $media['variants']['thumb']['url'] ?? '');
            $this->assertStringNotContainsString('storage', json_encode($media));

            $token = $media['publicToken'] ?? '';
            $dir = TestDatabase::mediaStoragePath() . '/' . $token;
            $this->assertFileExists($dir . '/original.webp');
            $this->assertFileExists($dir . '/thumb.webp');
            $this->assertFileExists($dir . '/medium.webp');
            $this->assertFileExists($dir . '/large.webp');

            $public = $app->handle(Request::create('GET', '/media/' . $token . '/thumb'));
            $this->assertSame(200, $public->status());
            $this->assertSame('image/webp', $public->header('Content-Type'));
            $this->assertSame('nosniff', $public->header('X-Content-Type-Options'));
            $this->assertStringContainsString('immutable', (string) $public->header('Cache-Control'));
            $this->assertSame((string) strlen($public->body()), $public->header('Content-Length'));

            $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . $token . '/original'))->status());
            $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . $token . '/poster'))->status());
        }
    }

    public function testRejectsUnsafeAndInvalidFiles(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $text = $this->tempFile('this is not an image');
        $invalid = $app->handle($this->uploadRequest([[
            'name' => 'note.jpg',
            'tmp_name' => $text,
            'error' => UPLOAD_ERR_OK,
            'size' => filesize($text),
            'type' => 'image/jpeg',
        ]], $csrf));
        $this->assertSame(422, $invalid->status());

        $spoofed = $app->handle($this->uploadRequest([[
            'name' => 'script.php',
            'tmp_name' => $this->imageFile('jpeg'),
            'error' => UPLOAD_ERR_OK,
            'size' => filesize($this->lastImagePath),
            'type' => 'image/jpeg',
        ]], $csrf));
        $this->assertSame(422, $spoofed->status());

        $mismatch = $app->handle($this->uploadRequest([[
            'name' => 'photo.png',
            'tmp_name' => $this->imageFile('jpeg'),
            'error' => UPLOAD_ERR_OK,
            'size' => filesize($this->lastImagePath),
            'type' => 'image/png',
        ]], $csrf));
        $this->assertSame(422, $mismatch->status());

        $corruptPath = $this->tempFile("\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xFF\xD9" . str_repeat('x', 50));
        $corrupt = $app->handle($this->uploadRequest([[
            'name' => 'corrupt.jpg',
            'tmp_name' => $corruptPath,
            'error' => UPLOAD_ERR_OK,
            'size' => filesize($corruptPath),
            'type' => 'image/jpeg',
        ]], $csrf));
        $this->assertSame(422, $corrupt->status());

        $noFile = $app->handle(Request::create('POST', '/api/admin/media', [
            'Content-Type' => 'multipart/form-data; boundary=x',
            'X-CSRF-Token' => $csrf,
        ]));
        $this->assertSame(422, $noFile->status());
        $this->assertSame(0, (int) $pdo->query('SELECT COUNT(*) FROM media')->fetchColumn());
    }

    public function testEnforcesFileSizeDimensionPixelAndBatchLimits(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);

        $app = TestDatabase::app($pdo, ['MEDIA_MAX_FILE_BYTES' => '500']);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);
        $tooLarge = $app->handle($this->uploadRequest([$this->imageFile('jpeg')], $csrf));
        $this->assertSame(413, $tooLarge->status());

        $app2 = TestDatabase::app($pdo, ['MEDIA_MAX_WIDTH' => '100']);
        TestDatabase::loginAdmin($app2);
        $csrf2 = TestDatabase::csrfToken($app2);
        $tooWide = $app2->handle($this->uploadRequest([$this->imageFile('jpeg')], $csrf2));
        $this->assertSame(422, $tooWide->status());

        $app3 = TestDatabase::app($pdo, ['MEDIA_MAX_PIXELS' => '1000']);
        TestDatabase::loginAdmin($app3);
        $csrf3 = TestDatabase::csrfToken($app3);
        $tooManyPixels = $app3->handle($this->uploadRequest([$this->imageFile('jpeg')], $csrf3));
        $this->assertSame(422, $tooManyPixels->status());

        $app4 = TestDatabase::app($pdo, ['MEDIA_MAX_BATCH_FILES' => '1']);
        TestDatabase::loginAdmin($app4);
        $csrf4 = TestDatabase::csrfToken($app4);
        $batch = $app4->handle($this->uploadRequest([$this->imageFile('jpeg'), $this->imageFile('png')], $csrf4));
        $this->assertSame(422, $batch->status());
    }

    public function testMetadataListingSearchPaginationAndPublicDelivery(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $upload = $app->handle($this->uploadRequest([$this->imageFile('jpeg', 'Alpha photo.jpg'), $this->imageFile('png', 'Beta graphic.png')], $csrf));
        $this->assertSame(201, $upload->status(), $upload->body());
        $items = $upload->jsonData()['data']['media'] ?? [];
        $this->assertCount(2, $items);
        $firstId = $items[0]['id'] ?? 0;

        $updated = $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/media/' . $firstId, [
            'alt_text' => 'تصویر نمونه فارسی',
            'caption' => 'Caption with unicode ☕',
        ], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(200, $updated->status(), $updated->body());
        $this->assertSame('تصویر نمونه فارسی', $updated->jsonData()['data']['media']['altText'] ?? null);
        $this->assertSame('Caption with unicode ☕', $updated->jsonData()['data']['media']['caption'] ?? null);

        $invalid = $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/media/' . $firstId, ['caption' => str_repeat('a', 501)], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(422, $invalid->status());
        $unknown = $app->handle(TestDatabase::jsonRequest('PATCH', '/api/admin/media/' . $firstId, ['unknown' => 'x'], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(422, $unknown->status());

        $list = $app->handle(Request::create('GET', '/api/admin/media', [], ['page' => '1', 'perPage' => '1']));
        $this->assertSame(200, $list->status());
        $this->assertCount(1, $list->jsonData()['data']['media'] ?? []);
        $this->assertSame(2, $list->jsonData()['data']['pagination']['total'] ?? null);

        $search = $app->handle(Request::create('GET', '/api/admin/media', [], ['search' => 'Alpha']));
        $this->assertCount(1, $search->jsonData()['data']['media'] ?? []);
        $png = $app->handle(Request::create('GET', '/api/admin/media', [], ['mimeType' => 'image/png']));
        $this->assertSame(1, $png->jsonData()['data']['pagination']['total'] ?? null);
        $sorted = $app->handle(Request::create('GET', '/api/admin/media', [], ['sort' => 'filename_asc']));
        $this->assertSame('Alpha photo.jpg', $sorted->jsonData()['data']['media'][0]['originalFilename'] ?? null);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/admin/media/999'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/missing/token/thumb'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . str_repeat('a', 32) . '/thumb'))->status());
        $uploadedToken = $items[0]['publicToken'] ?? '';
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . $uploadedToken . '/../original'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/../../etc/passwd'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . $uploadedToken . '/../large.webp'))->status());
    }

    public function testDeletionProtectsReferencedMediaAndDeletesUnusedFiles(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $upload = $app->handle($this->uploadRequest([$this->imageFile('jpeg'), $this->imageFile('png')], $csrf));
        $items = $upload->jsonData()['data']['media'] ?? [];
        $used = $items[0];
        $unused = $items[1];

        $doc = [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => 'Body']],
            ], [
                'type' => 'image',
                'attrs' => [
                    'src' => $used['variants']['large']['url'],
                    'alt' => 'Used image',
                    'mediaId' => $used['id'],
                    'mediaToken' => $used['publicToken'],
                    'width' => $used['width'],
                    'height' => $used['height'],
                ],
            ]],
        ];
        $post = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/posts', [
            'title' => 'Media reference test',
            'slug' => 'media-reference-test',
            'content' => $doc,
            'coverImageUrl' => $used['variants']['large']['url'],
            'status' => 'published',
        ], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(201, $post->status(), $post->body());

        $blocked = $app->handle(TestDatabase::jsonRequest('DELETE', '/api/admin/media/' . $used['id'], [], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(409, $blocked->status());
        $this->assertSame('media_in_use', $blocked->jsonData()['error']['code'] ?? null);
        $this->assertArrayHasKey('usage', $blocked->jsonData()['error']['fields'] ?? []);

        $deleted = $app->handle(TestDatabase::jsonRequest('DELETE', '/api/admin/media/' . $unused['id'], [], '127.0.0.1', ['X-CSRF-Token' => $csrf]));
        $this->assertSame(200, $deleted->status());
        $this->assertDirectoryDoesNotExist(TestDatabase::mediaStoragePath() . '/' . $unused['publicToken']);
        $this->assertSame(404, $app->handle(Request::create('GET', '/media/' . $unused['publicToken'] . '/thumb'))->status());
    }

    /**
     * @param list<array<string, mixed>> $files
     */
    private function uploadRequest(array $files, ?string $csrf): Request
    {
        $headers = [
            'Content-Type' => 'multipart/form-data; boundary=----mmtest',
            'Accept' => 'application/json',
        ];
        if ($csrf !== null) {
            $headers['X-CSRF-Token'] = $csrf;
        }
        return Request::create('POST', '/api/admin/media', $headers, [], '', '127.0.0.1', ['files' => $files]);
    }

    private ?string $lastImagePath = null;

    /**
     * @return array{name: string, tmp_name: string, error: int, size: int, type: string}
     */
    private function imageFile(string $type, ?string $name = null): array
    {
        $width = 800;
        $height = 600;
        $path = $this->tempFile('');
        $this->lastImagePath = $path;
        $image = imagecreatetruecolor($width, $height);
        $color = imagecolorallocate($image, 30, 120, 200);
        imagefilledrectangle($image, 0, 0, $width, $height, $color);
        $extension = match ($type) {
            'png' => 'png',
            'webp' => 'webp',
            default => 'jpg',
        };
        $mime = match ($type) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => 'image/jpeg',
        };
        if ($type === 'png') {
            imagepng($image, $path);
        } elseif ($type === 'webp') {
            imagewebp($image, $path, 80);
        } else {
            imagejpeg($image, $path, 85);
        }
        imagedestroy($image);
        return [
            'name' => $name ?? 'photo.' . $extension,
            'tmp_name' => $path,
            'error' => UPLOAD_ERR_OK,
            'size' => (int) filesize($path),
            'type' => $mime,
        ];
    }

    private function tempFile(string $contents): string
    {
        $path = tempnam(sys_get_temp_dir(), 'mm-media-test-');
        if ($path === false) {
            $this->fail('Unable to create temporary test file.');
        }
        $this->temporaryFiles[] = $path;
        if ($contents !== '') {
            file_put_contents($path, $contents);
        }
        return $path;
    }
}
