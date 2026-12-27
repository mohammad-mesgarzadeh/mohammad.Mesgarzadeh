<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class PortfolioApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testPublicPortfolioEndpointsReturnEmptyHonestStateAndAdminRequiresAuth(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        foreach (['/api/projects', '/api/services', '/api/skills', '/api/skill-categories', '/api/experiences'] as $path) {
            $response = $app->handle(Request::create('GET', $path));
            $this->assertSame(200, $response->status(), $path);
        }
        $this->assertSame([], $app->handle(Request::create('GET', '/api/experiences'))->jsonData()['data']['experiences'] ?? null);

        foreach (['/api/admin/projects', '/api/admin/services', '/api/admin/skills', '/api/admin/skill-categories', '/api/admin/experiences', '/api/admin/project-categories'] as $path) {
            $this->assertSame(401, $app->handle(Request::create('GET', $path))->status(), $path);
        }
    }

    public function testProjectCrudLifecycleFiltersMediaProtectionAndCategories(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/project-categories', [
            'id' => 'applications',
            'label' => 'Web applications',
            'shortLabel' => 'Applications',
            'displayOrder' => 10,
        ]);
        $this->assertSame(201, $category->status(), $category->body());
        $duplicateCategory = $this->adminJson($app, 'POST', '/api/admin/project-categories', ['id' => 'applications', 'label' => 'X', 'shortLabel' => 'X']);
        $this->assertSame(422, $duplicateCategory->status());

        $invalid = $this->adminJson($app, 'POST', '/api/admin/projects', [
            'title' => '',
            'slug' => 'Bad slug',
            'shortDescription' => '',
            'categoryId' => 'applications',
            'liveUrl' => 'javascript:alert(1)',
            'accent' => 'neon',
        ]);
        $this->assertSame(422, $invalid->status());
        $fields = $invalid->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('title', $fields);
        $this->assertArrayHasKey('slug', $fields);
        $this->assertArrayHasKey('liveUrl', $fields);
        $this->assertArrayHasKey('accent', $fields);

        $mediaToken = str_repeat('c', 32);
        $mediaId = $this->insertMediaRow($pdo, $mediaToken);
        $payload = [
            'title' => 'Project One',
            'slug' => 'project-one',
            'shortDescription' => 'Short project summary',
            'description' => 'Long project details',
            'categoryId' => 'applications',
            'features' => ['Feature one', 'Feature two'],
            'technologies' => ['React', 'TypeScript'],
            'githubUrl' => 'https://github.com/example/project-one',
            'liveUrl' => 'https://example.test/project-one',
            'coverImageUrl' => '/media/' . $mediaToken . '/large',
            'imageAlt' => 'Project cover alt',
            'imageWidth' => 1200,
            'imageHeight' => 800,
            'accent' => 'navy',
            'featured' => true,
            'displayOrder' => 10,
            'status' => 'draft',
            'metaTitle' => 'Project SEO title',
            'metaDescription' => 'Project SEO description',
        ];
        $created = $this->adminJson($app, 'POST', '/api/admin/projects', $payload);
        $this->assertSame(201, $created->status(), $created->body());
        $project = $created->jsonData()['data']['project'] ?? [];
        $projectId = $project['id'] ?? 0;
        $this->assertSame('draft', $project['status']);
        $this->assertSame('live', $project['linkKind']);
        $this->assertSame(['Feature one', 'Feature two'], $project['features']);

        $duplicate = $this->adminJson($app, 'POST', '/api/admin/projects', $payload);
        $this->assertSame(422, $duplicate->status());
        $this->assertArrayHasKey('slug', $duplicate->jsonData()['error']['fields'] ?? []);

        $this->assertSame(0, count($app->handle(Request::create('GET', '/api/projects'))->jsonData()['data']['projects'] ?? []));
        $this->assertSame(404, $app->handle(Request::create('GET', '/api/projects/project-one'))->status());

        $published = $this->adminJson($app, 'PATCH', '/api/admin/projects/' . $projectId . '/status', ['status' => 'published']);
        $this->assertSame(200, $published->status());
        $publicList = $app->handle(Request::create('GET', '/api/projects'));
        $this->assertCount(1, $publicList->jsonData()['data']['projects'] ?? []);
        $publicProject = $publicList->jsonData()['data']['projects'][0] ?? [];
        $this->assertArrayNotHasKey('status', $publicProject);
        $this->assertSame('portfolio', 'portfolio');
        $detail = $app->handle(Request::create('GET', '/api/projects/project-one'));
        $this->assertSame(200, $detail->status());
        $this->assertSame('Project One', $detail->jsonData()['data']['project']['title'] ?? null);

        $list = $app->handle(Request::create('GET', '/api/admin/projects', [], ['status' => 'published', 'search' => 'Project', 'categoryId' => 'applications', 'page' => '1', 'perPage' => '10']));
        $this->assertSame(1, $list->jsonData()['data']['pagination']['total'] ?? null);
        $this->assertSame('Project One', $list->jsonData()['data']['projects'][0]['title'] ?? null);
        $this->assertSame(422, $app->handle(Request::create('GET', '/api/admin/projects', [], ['status' => 'deleted']))->status());

        $updated = $this->adminJson($app, 'PUT', '/api/admin/projects/' . $projectId, array_merge($payload, ['title' => 'Project One Updated', 'featured' => false]));
        $this->assertSame(200, $updated->status());
        $this->assertSame('Project One Updated', $updated->jsonData()['data']['project']['title'] ?? null);

        $inUseCategory = $this->adminJson($app, 'DELETE', '/api/admin/project-categories/applications');
        $this->assertSame(409, $inUseCategory->status());
        $categoryUpdate = $this->adminJson($app, 'PUT', '/api/admin/project-categories/applications', ['label' => 'Applications', 'shortLabel' => 'Apps', 'displayOrder' => 5]);
        $this->assertSame(200, $categoryUpdate->status());

        $blockedMedia = $this->adminJson($app, 'DELETE', '/api/admin/media/' . $mediaId);
        $this->assertSame(409, $blockedMedia->status());
        $this->assertArrayHasKey('usage', $blockedMedia->jsonData()['error']['fields'] ?? []);

        $archived = $this->adminJson($app, 'PATCH', '/api/admin/projects/' . $projectId . '/status', ['status' => 'archived']);
        $this->assertSame(200, $archived->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/api/projects/project-one'))->status());
        $this->assertSame(404, $app->handle(Request::create('GET', '/api/admin/projects/999'))->status());
    }

    public function testMutationsRequireCsrfAndServicesPreserveStableIdsAndWarnOnDeactivation(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);
        TestDatabase::insertMessage($pdo, ['service' => 'website-development']);

        $noCsrf = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/services', [
            'id' => 'website-development',
            'title' => 'Website Development',
            'summary' => 'Summary',
        ]));
        $this->assertSame(403, $noCsrf->status());

        $created = $this->adminJson($app, 'POST', '/api/admin/services', [
            'id' => 'website-development',
            'number' => '01',
            'title' => 'Website Development',
            'summary' => 'Responsive websites',
            'detailedDescription' => 'Detailed service description',
            'icon' => 'globe',
            'deliverables' => ['Accessible layouts'],
            'relatedProjectSlugs' => ['project-one'],
            'displayOrder' => 10,
            'isActive' => true,
        ]);
        $this->assertSame(201, $created->status(), $created->body());
        $service = $created->jsonData()['data']['service'] ?? [];
        $this->assertSame('website-development', $service['id']);
        $this->assertSame(1, $service['contactMessageCount'] ?? null);

        $duplicate = $this->adminJson($app, 'POST', '/api/admin/services', [
            'id' => 'website-development',
            'number' => '02',
            'title' => 'Duplicate',
            'summary' => 'Duplicate',
        ]);
        $this->assertSame(422, $duplicate->status());

        $badIcon = $this->adminJson($app, 'PUT', '/api/admin/services/website-development', [
            'number' => '01',
            'title' => 'Website Development',
            'summary' => 'Responsive websites',
            'icon' => 'evil-icon',
        ]);
        $this->assertSame(422, $badIcon->status());

        $warned = $this->adminJson($app, 'PATCH', '/api/admin/services/website-development/status', ['isActive' => false]);
        $this->assertSame(200, $warned->status());
        $this->assertSame(false, $warned->jsonData()['data']['service']['isActive'] ?? null);
        $this->assertArrayHasKey('warning', $warned->jsonData()['data']['service'] ?? []);
        $this->assertSame(0, count($app->handle(Request::create('GET', '/api/services'))->jsonData()['data']['services'] ?? []));

        $updated = $this->adminJson($app, 'PUT', '/api/admin/services/website-development', [
            'number' => '01',
            'title' => 'Website Development Updated',
            'summary' => 'Updated summary',
            'deliverables' => ['Updated feature'],
            'relatedProjectSlugs' => [],
            'isActive' => true,
        ]);
        $this->assertSame(200, $updated->status());
        $this->assertSame('website-development', $updated->jsonData()['data']['service']['id'] ?? null);
        $detail = $app->handle(Request::create('GET', '/api/admin/services/website-development'));
        $this->assertSame(200, $detail->status());
        $this->assertSame(1, count($app->handle(Request::create('GET', '/api/services'))->jsonData()['data']['services'] ?? []));

        // Existing contact submissions still accept the unchanged service ID.
        $contact = $app->handle(TestDatabase::jsonRequest('POST', '/api/contact', TestDatabase::validPayload(['service' => 'website-development'])));
        $this->assertSame(201, $contact->status(), $contact->body());
    }

    public function testSkillsAndCategoriesValidationAndDeletionProtection(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/skill-categories', [
            'id' => 'frameworks-styling',
            'title' => 'Frameworks & Styling',
            'description' => 'Tools used in projects',
            'displayOrder' => 10,
        ]);
        $this->assertSame(201, $category->status(), $category->body());

        $skill = $this->adminJson($app, 'POST', '/api/admin/skills', [
            'name' => 'React',
            'slug' => 'react',
            'categoryId' => 'frameworks-styling',
            'icon' => 'skills/react-original.svg',
            'displayOrder' => 10,
            'featured' => true,
            'isActive' => true,
        ]);
        $this->assertSame(201, $skill->status(), $skill->body());
        $skillId = $skill->jsonData()['data']['skill']['id'] ?? 0;

        $duplicate = $this->adminJson($app, 'POST', '/api/admin/skills', [
            'name' => 'React again',
            'slug' => 'react',
            'categoryId' => 'frameworks-styling',
            'isActive' => true,
        ]);
        $this->assertSame(422, $duplicate->status());

        $invalid = $this->adminJson($app, 'POST', '/api/admin/skills', [
            'name' => 'Bad icon',
            'slug' => 'bad-icon',
            'categoryId' => 'missing',
            'icon' => 'javascript:alert(1)',
        ]);
        $this->assertSame(422, $invalid->status());

        $list = $app->handle(Request::create('GET', '/api/admin/skills', [], ['search' => 'React', 'categoryId' => 'frameworks-styling', 'active' => 'true']));
        $this->assertSame(1, $list->jsonData()['data']['pagination']['total'] ?? null);

        $publicSkills = $app->handle(Request::create('GET', '/api/skills'));
        $this->assertSame(200, $publicSkills->status());
        $this->assertCount(1, $publicSkills->jsonData()['data']['groups'] ?? []);
        $this->assertSame('skills/react-original.svg', $publicSkills->jsonData()['data']['groups'][0]['skills'][0]['logo'] ?? null);

        $blockedDelete = $this->adminJson($app, 'DELETE', '/api/admin/skill-categories/frameworks-styling');
        $this->assertSame(409, $blockedDelete->status());

        $updated = $this->adminJson($app, 'PUT', '/api/admin/skills/' . $skillId, [
            'name' => 'React',
            'slug' => 'react',
            'categoryId' => 'frameworks-styling',
            'icon' => null,
            'featured' => false,
            'isActive' => false,
        ]);
        $this->assertSame(200, $updated->status());
        $this->assertCount(0, $app->handle(Request::create('GET', '/api/skills'))->jsonData()['data']['groups'] ?? []);

        $deleted = $this->adminJson($app, 'DELETE', '/api/admin/skills/' . $skillId);
        $this->assertSame(200, $deleted->status());
        $deletedCategory = $this->adminJson($app, 'DELETE', '/api/admin/skill-categories/frameworks-styling');
        $this->assertSame(200, $deletedCategory->status());
    }

    public function testExperienceCrudDateValidationAndPublicVisibility(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);
        $csrf = TestDatabase::csrfToken($app);

        $this->assertSame([], $app->handle(Request::create('GET', '/api/experiences'))->jsonData()['data']['experiences'] ?? null);

        $badRange = $this->adminJson($app, 'POST', '/api/admin/experiences', [
            'positionTitle' => 'Frontend Developer',
            'organization' => 'Example Studio',
            'startDate' => '2024-06-01',
            'endDate' => '2024-01-01',
            'technologies' => ['React'],
            'status' => 'published',
        ]);
        $this->assertSame(422, $badRange->status());
        $this->assertArrayHasKey('endDate', $badRange->jsonData()['error']['fields'] ?? []);

        $badCurrent = $this->adminJson($app, 'POST', '/api/admin/experiences', [
            'positionTitle' => 'Frontend Developer',
            'organization' => 'Example Studio',
            'startDate' => '2024-06-01',
            'endDate' => '2024-07-01',
            'isCurrent' => true,
        ]);
        $this->assertSame(422, $badCurrent->status());

        $created = $this->adminJson($app, 'POST', '/api/admin/experiences', [
            'positionTitle' => 'Frontend Developer',
            'organization' => 'Example Studio',
            'employmentType' => 'Full-time',
            'location' => 'Remote',
            'description' => 'Built accessible interfaces.',
            'startDate' => '2024-01-01',
            'endDate' => '2024-06-01',
            'isCurrent' => false,
            'technologies' => ['React', 'TypeScript'],
            'displayOrder' => 10,
            'status' => 'draft',
        ]);
        $this->assertSame(201, $created->status(), $created->body());
        $experience = $created->jsonData()['data']['experience'] ?? [];
        $experienceId = $experience['id'] ?? 0;
        $this->assertSame('draft', $experience['status']);
        $this->assertSame([], $app->handle(Request::create('GET', '/api/experiences'))->jsonData()['data']['experiences'] ?? null);

        $published = $this->adminJson($app, 'PATCH', '/api/admin/experiences/' . $experienceId . '/status', ['status' => 'published']);
        $this->assertSame(200, $published->status());
        $public = $app->handle(Request::create('GET', '/api/experiences'));
        $this->assertCount(1, $public->jsonData()['data']['experiences'] ?? []);
        $this->assertSame('Frontend Developer', $public->jsonData()['data']['experiences'][0]['positionTitle'] ?? null);

        $current = $this->adminJson($app, 'PUT', '/api/admin/experiences/' . $experienceId, [
            'positionTitle' => 'Frontend Developer',
            'organization' => 'Example Studio',
            'startDate' => '2024-01-01',
            'isCurrent' => true,
            'technologies' => [],
            'status' => 'published',
        ]);
        $this->assertSame(200, $current->status());
        $this->assertArrayHasKey('endDate', $current->jsonData()['data']['experience'] ?? []);
        $this->assertNull($current->jsonData()['data']['experience']['endDate']);

        $deleted = $this->adminJson($app, 'DELETE', '/api/admin/experiences/' . $experienceId);
        $this->assertSame(200, $deleted->status());
        $this->assertSame(404, $this->adminJson($app, 'GET', '/api/admin/experiences/' . $experienceId)->status());
    }

    private function insertMediaRow($pdo, string $token): int
    {
        $now = gmdate('Y-m-d H:i:s');
        $variants = json_encode([
            'thumb' => ['width' => 320, 'height' => 213, 'bytes' => 100],
            'medium' => ['width' => 640, 'height' => 427, 'bytes' => 200],
            'large' => ['width' => 1200, 'height' => 800, 'bytes' => 300],
        ]);
        $statement = $pdo->prepare(
            'INSERT INTO media (public_token, original_filename, storage_key, mime_type, file_extension, file_size, width, height, alt_text, caption, checksum, variants_json, created_at, updated_at)
             VALUES (:token, :filename, :key, :mime, :ext, :size, :width, :height, NULL, NULL, :checksum, :variants, :created_at, :updated_at)',
        );
        $statement->execute([
            ':token' => $token,
            ':filename' => 'project-cover.jpg',
            ':key' => $token,
            ':mime' => 'image/jpeg',
            ':ext' => 'jpg',
            ':size' => 1000,
            ':width' => 1200,
            ':height' => 800,
            ':checksum' => str_repeat('d', 64),
            ':variants' => $variants,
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
        $request = in_array($method, ['GET', 'DELETE'], true)
            ? TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token])
            : TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]);
        return $app->handle($request);
    }
}
