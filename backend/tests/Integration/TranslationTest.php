<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use App\Support\Locale;
use App\Support\Translator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class TranslationTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testLocaleAllowlistDefaultsToEnglish(): void
    {
        $this->assertSame('en', Locale::normalize(null));
        $this->assertSame('en', Locale::normalize('de'));
        $this->assertSame('fa', Locale::normalize('fa'));
        $this->assertSame('en', Locale::resolve(Request::create('GET', '/api/projects')));
        $this->assertSame(
            'fa',
            Locale::resolve(Request::create('GET', '/api/projects', ['X-Locale' => 'fa'])),
        );
        $this->assertSame(
            'fa',
            Locale::resolve(Request::create('GET', '/api/projects', [], ['locale' => 'fa'])),
        );
        $this->assertSame(
            'en',
            Locale::resolve(Request::create('GET', '/api/projects', ['X-Locale' => 'xx'])),
        );
    }

    public function testTranslatorTranslatesKnownMessagesAndPreservesUnknownOnes(): void
    {
        $this->assertSame(
            'The requested project was not found.',
            Translator::translate('The requested project was not found.', 'en'),
        );
        $this->assertSame(
            'پروژه درخواستی پیدا نشد.',
            Translator::translate('The requested project was not found.', 'fa'),
        );
        $this->assertSame(
            'Untranslated custom message',
            Translator::translate('Untranslated custom message', 'fa'),
        );
    }

    public function testAdminTranslationApiPersistsAndPublishesPersianContent(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $this->admin($app, 'POST', '/api/admin/project-categories', [
            'id' => 'tools',
            'label' => 'Tools',
            'shortLabel' => 'Tools',
        ]);
        $created = $this->admin($app, 'POST', '/api/admin/projects', [
            'title' => 'Weather App',
            'slug' => 'weather-app',
            'shortDescription' => 'Realtime weather',
            'categoryId' => 'tools',
            'technologies' => ['React'],
            'liveUrl' => 'https://example.test/weather',
            'status' => 'published',
        ]);
        $projectId = (string) $created['project']['id'];

        $draft = $this->admin($app, 'PUT', '/api/admin/translations/project/' . $projectId, [
            'locale' => 'fa',
            'status' => 'draft',
            'slug' => 'weather-app-fa',
            'fields' => [
                'title' => 'اپلیکیشن آب‌وهوا',
                'description' => 'نمایش آب‌وهوای لحظه‌ای',
                'features' => ['نمایش شرایط فعلی'],
            ],
        ]);
        $this->assertSame('draft', $draft['translation']['status']);
        $this->assertSame('fa', $draft['translation']['locale']);

        // Draft translations must stay private on public endpoints.
        $englishFallback = $this->publicGet($app, '/api/projects?locale=fa');
        $this->assertSame('Weather App', $englishFallback['projects'][0]['title']);
        $this->assertFalse($englishFallback['projects'][0]['translationAvailable']);
        $this->assertSame('en', $englishFallback['projects'][0]['language']);

        $this->admin($app, 'PUT', '/api/admin/translations/project/' . $projectId, [
            'locale' => 'fa',
            'status' => 'published',
            'slug' => 'weather-app-fa',
            'fields' => [
                'title' => 'اپلیکیشن آب‌وهوا',
                'description' => 'نمایش آب‌وهوای لحظه‌ای',
                'features' => ['نمایش شرایط فعلی'],
            ],
        ]);

        $persian = $this->publicGet($app, '/api/projects?locale=fa');
        $this->assertSame('اپلیکیشن آب‌وهوا', $persian['projects'][0]['title']);
        $this->assertTrue($persian['projects'][0]['translationAvailable']);
        $this->assertSame('fa', $persian['projects'][0]['language']);
        $this->assertSame('weather-app', $persian['projects'][0]['sourceSlug']);
        $this->assertSame('weather-app-fa', $persian['projects'][0]['slug']);

        $byLocalizedSlug = $this->publicGet(
            $app,
            '/api/projects/' . rawurlencode('weather-app-fa') . '?locale=fa',
        );
        $this->assertSame('اپلیکیشن آب‌وهوا', $byLocalizedSlug['project']['title']);

        $english = $this->publicGet($app, '/api/projects');
        $this->assertSame('Weather App', $english['projects'][0]['title']);
        $this->assertSame('en', $english['locale']);
        $this->assertStringContainsString('en', strtolower((string) $english['_headers']['content-language']));
    }

    public function testPublicApiDefaultsToEnglishAndReturnsPersianErrors(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $response = $app->handle(Request::create('GET', '/api/projects/missing-project'));
        $payload = $response->jsonData();
        $this->assertSame('en', $response->header('Content-Language'));
        $this->assertSame('The requested project was not found.', $payload['error']['message']);

        $persian = $app->handle(
            Request::create('GET', '/api/projects/missing-project', ['X-Locale' => 'fa']),
        );
        $persianPayload = $persian->jsonData();
        $this->assertSame('fa', $persian->header('Content-Language'));
        $this->assertSame('پروژه درخواستی پیدا نشد.', $persianPayload['error']['message']);
        $this->assertSame('not_found', $persianPayload['error']['code']);
        $this->assertStringContainsString('X-Locale', (string) $persian->header('Vary'));
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    private function admin(Application $app, string $method, string $path, array $payload): array
    {
        $csrf = TestDatabase::csrfToken($app);
        $response = $app->handle(
            TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $csrf]),
        );
        $this->assertGreaterThanOrEqual(200, $response->status(), (string) $response->body());
        $this->assertLessThan(300, $response->status(), (string) $response->body());
        return (array) ($response->jsonData()['data'] ?? []);
    }

    /**
     * @return array<string, mixed>
     */
    private function publicGet(Application $app, string $path): array
    {
        $parts = explode('?', $path, 2);
        $query = [];
        if (isset($parts[1])) {
            parse_str($parts[1], $query);
        }
        $response = $app->handle(Request::create('GET', $parts[0], [], $query));
        $this->assertSame(200, $response->status(), (string) $response->body());
        $payload = (array) ($response->jsonData()['data'] ?? []);
        $payload['_headers'] = array_change_key_case($response->headers(), CASE_LOWER);
        return $payload;
    }
    public function testCorsPreflightAllowsLocaleHeaderAndMaintainsVaryDimensions(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $preflight = $app->handle(Request::create('OPTIONS', '/api/projects', [
            'Origin' => 'http://localhost:5173',
            'Access-Control-Request-Method' => 'GET',
            'Access-Control-Request-Headers' => 'x-locale',
        ]));
        $this->assertSame(204, $preflight->status());
        $this->assertSame('http://localhost:5173', $preflight->header('Access-Control-Allow-Origin'));
        $this->assertStringContainsString('X-Locale', (string) $preflight->header('Access-Control-Allow-Headers'));
        $this->assertStringContainsString('Origin', (string) $preflight->header('Vary'));
        $this->assertStringContainsString('X-Locale', (string) $preflight->header('Vary'));

        $blocked = $app->handle(Request::create('GET', '/api/projects', [
            'Origin' => 'http://evil.example.test',
        ]));
        $this->assertSame(403, $blocked->status());
    }
}
