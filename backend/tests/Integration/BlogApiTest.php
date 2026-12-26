<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class BlogApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testAdminBlogEndpointsRequireAuthentication(): void
    {
        $pdo = TestDatabase::pdo();
        $app = TestDatabase::app($pdo);

        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/posts'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/posts/1'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/posts/1/preview'))->status());
        $this->assertSame(401, $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/posts', $this->postPayload()))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/categories'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/tags'))->status());
    }

    public function testAdminMutationsRequireCsrfToken(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $create = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/posts', $this->postPayload()));
        $this->assertSame(403, $create->status());
        $this->assertSame(0, (int) $pdo->query('SELECT COUNT(*) FROM posts')->fetchColumn());

        $category = $app->handle(TestDatabase::jsonRequest('POST', '/api/admin/categories', ['name' => 'News', 'slug' => 'news']));
        $this->assertSame(403, $category->status());
        $this->assertSame(0, (int) $pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn());
    }

    public function testPostLifecycleAndPublicVisibility(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/categories', [
            'name' => 'Engineering',
            'slug' => 'engineering',
            'description' => 'Deep dives',
        ]);
        $this->assertSame(201, $category->status());
        $categoryId = $category->jsonData()['data']['category']['id'] ?? null;
        $this->assertIsInt($categoryId);

        $tag = $this->adminJson($app, 'POST', '/api/admin/tags', ['name' => 'Architecture', 'slug' => 'architecture']);
        $this->assertSame(201, $tag->status());
        $tagId = $tag->jsonData()['data']['tag']['id'] ?? null;
        $this->assertIsInt($tagId);

        $created = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
            'title' => 'First article',
            'slug' => 'first-article',
            'categoryId' => $categoryId,
            'tagIds' => [$tagId],
        ]));
        $this->assertSame(201, $created->status());
        $post = $created->jsonData()['data']['post'] ?? [];
        $postId = $post['id'] ?? null;
        $this->assertIsInt($postId);
        $this->assertSame('draft', $post['status']);
        $this->assertNull($post['publishedAt']);
        $this->assertSame('engineering', $post['category']['slug'] ?? null);
        $this->assertSame('architecture', $post['tags'][0]['slug'] ?? null);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/posts/first-article'))->status());
        $this->assertSame(0, count($app->handle(Request::create('GET', '/api/posts'))->jsonData()['data']['posts'] ?? []));

        $updated = $this->adminJson($app, 'PUT', '/api/admin/posts/' . $postId, $this->postPayload([
            'title' => 'First article revised',
            'slug' => 'first-article',
            'excerpt' => 'Revised excerpt',
            'isFeatured' => true,
            'categoryId' => $categoryId,
            'tagIds' => [$tagId],
        ]));
        $this->assertSame(200, $updated->status());
        $this->assertSame('First article revised', $updated->jsonData()['data']['post']['title'] ?? null);

        $published = $this->adminJson($app, 'PATCH', '/api/admin/posts/' . $postId . '/status', ['status' => 'published']);
        $this->assertSame(200, $published->status());
        $publishedPost = $published->jsonData()['data']['post'] ?? [];
        $this->assertSame('published', $publishedPost['status']);
        $this->assertNotNull($publishedPost['publishedAt']);

        $public = $app->handle(Request::create('GET', '/api/posts/first-article'));
        $this->assertSame(200, $public->status());
        $publicPost = $public->jsonData()['data']['post'] ?? [];
        $this->assertSame('First article revised', $publicPost['title']);
        $this->assertArrayNotHasKey('status', $publicPost);
        $this->assertArrayNotHasKey('id', $publicPost);
        $this->assertSame(1, $publicPost['content']['type'] === 'doc' ? 1 : 0);
        $this->assertTrue($publicPost['isFeatured']);

        $archived = $this->adminJson($app, 'PATCH', '/api/admin/posts/' . $postId . '/status', ['status' => 'archived']);
        $this->assertSame(200, $archived->status());
        $this->assertSame('archived', $archived->jsonData()['data']['post']['status'] ?? null);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/posts/first-article'))->status());
        $this->assertSame(0, count($app->handle(Request::create('GET', '/api/posts'))->jsonData()['data']['posts'] ?? []));
    }

    public function testDuplicateSlugIsRejected(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $first = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload(['slug' => 'unique-slug']));
        $this->assertSame(201, $first->status());

        $second = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload(['slug' => 'unique-slug']));
        $this->assertSame(422, $second->status());
        $errors = $second->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('slug', $errors);
        $this->assertSame(1, (int) $pdo->query('SELECT COUNT(*) FROM posts')->fetchColumn());
    }

    public function testSlugCanBeKeptWhenUpdatingSamePost(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $created = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload(['slug' => 'same-slug']));
        $id = $created->jsonData()['data']['post']['id'] ?? 0;

        $updated = $this->adminJson($app, 'PUT', '/api/admin/posts/' . $id, $this->postPayload([
            'slug' => 'same-slug',
            'title' => 'Updated without changing slug',
        ]));
        $this->assertSame(200, $updated->status());
    }

    public function testMissingRelationsAndUnknownPostAreRejected(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $invalid = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
            'categoryId' => 999,
            'tagIds' => [888],
        ]));
        $this->assertSame(422, $invalid->status());
        $errors = $invalid->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('categoryId', $errors);
        $this->assertArrayHasKey('tagIds', $errors);

        $this->assertSame(404, $this->adminJson($app, 'GET', '/api/admin/posts/999')->status());
        $this->assertSame(404, $this->adminJson($app, 'PATCH', '/api/admin/posts/999/status', ['status' => 'published'])->status());
        $this->assertSame(404, $this->adminJson($app, 'GET', '/api/admin/posts/999/preview')->status());
    }

    public function testPreviewReturnsUnpublishedArticleOnlyToAdmins(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $created = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload(['slug' => 'draft-preview']));
        $id = $created->jsonData()['data']['post']['id'] ?? 0;

        $preview = $this->adminJson($app, 'GET', '/api/admin/posts/' . $id . '/preview');
        $this->assertSame(200, $preview->status());
        $this->assertTrue($preview->jsonData()['data']['preview'] ?? false);
        $this->assertSame('draft-preview', $preview->jsonData()['data']['post']['slug'] ?? null);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/posts/draft-preview'))->status());
    }

    public function testAdminListingSupportsStatusSearchSortAndPagination(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        for ($i = 1; $i <= 12; $i++) {
            $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
                'title' => 'Article ' . $i,
                'slug' => 'article-' . $i,
                'excerpt' => $i % 2 === 0 ? 'Even article' : 'Odd article',
                'status' => $i <= 4 ? 'published' : ($i <= 10 ? 'draft' : 'archived'),
            ]));
        }

        $page = $app->handle(Request::create('GET', '/api/admin/posts', [], ['page' => '1', 'perPage' => '5']));
        $this->assertSame(200, $page->status());
        $data = $page->jsonData()['data'] ?? [];
        $this->assertCount(5, $data['posts'] ?? []);
        $this->assertSame(12, $data['pagination']['total'] ?? null);
        $this->assertArrayNotHasKey('content', $data['posts'][0] ?? []);

        $drafts = $app->handle(Request::create('GET', '/api/admin/posts', [], ['status' => 'draft']));
        $this->assertSame(6, $drafts->jsonData()['data']['pagination']['total'] ?? null);

        $search = $app->handle(Request::create('GET', '/api/admin/posts', [], ['q' => 'Article 12']));
        $searchPosts = $search->jsonData()['data']['posts'] ?? [];
        $this->assertCount(1, $searchPosts);
        $this->assertSame('article-12', $searchPosts[0]['slug'] ?? null);

        $invalidStatus = $app->handle(Request::create('GET', '/api/admin/posts', [], ['status' => 'deleted']));
        $this->assertSame(422, $invalidStatus->status());
    }

    public function testPublicListingSupportsSearchCategoryTagAndPagination(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $php = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'PHP', 'slug' => 'php']);
        $js = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'JavaScript', 'slug' => 'javascript']);
        $phpId = $php->jsonData()['data']['category']['id'] ?? 0;
        $jsId = $js->jsonData()['data']['category']['id'] ?? 0;

        $api = $this->adminJson($app, 'POST', '/api/admin/tags', ['name' => 'API', 'slug' => 'api']);
        $ui = $this->adminJson($app, 'POST', '/api/admin/tags', ['name' => 'UI', 'slug' => 'ui']);
        $apiId = $api->jsonData()['data']['tag']['id'] ?? 0;
        $uiId = $ui->jsonData()['data']['tag']['id'] ?? 0;

        $posts = [
            ['PHP API design', 'php-api-design', $phpId, [$apiId], 'published'],
            ['PHP testing', 'php-testing', $phpId, [$uiId], 'published'],
            ['JavaScript rendering', 'javascript-rendering', $jsId, [$uiId], 'published'],
            ['Draft PHP notes', 'draft-php-notes', $phpId, [$apiId], 'draft'],
            ['Archived PHP legacy', 'archived-php-legacy', $phpId, [$apiId], 'archived'],
        ];
        foreach ($posts as [$title, $slug, $categoryId, $tagIds, $status]) {
            $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
                'title' => $title,
                'slug' => $slug,
                'excerpt' => 'Excerpt for ' . $title,
                'categoryId' => $categoryId,
                'tagIds' => $tagIds,
                'status' => $status,
            ]));
        }

        $all = $app->handle(Request::create('GET', '/api/posts'));
        $this->assertSame(200, $all->status());
        $this->assertSame(3, $all->jsonData()['data']['pagination']['total'] ?? null);

        $byCategory = $app->handle(Request::create('GET', '/api/posts', [], ['category' => 'php']));
        $this->assertSame(2, $byCategory->jsonData()['data']['pagination']['total'] ?? null);

        $byTag = $app->handle(Request::create('GET', '/api/posts', [], ['tag' => 'ui']));
        $tagPosts = $byTag->jsonData()['data']['posts'] ?? [];
        $this->assertSame(2, $byTag->jsonData()['data']['pagination']['total'] ?? null);
        $this->assertCount(2, $tagPosts);

        $search = $app->handle(Request::create('GET', '/api/posts', [], ['q' => 'rendering']));
        $searchPosts = $search->jsonData()['data']['posts'] ?? [];
        $this->assertCount(1, $searchPosts);
        $this->assertSame('javascript-rendering', $searchPosts[0]['slug'] ?? null);

        $paged = $app->handle(Request::create('GET', '/api/posts', [], ['page' => '2', 'perPage' => '2']));
        $this->assertCount(1, $paged->jsonData()['data']['posts'] ?? []);
        $this->assertSame(2, $paged->jsonData()['data']['pagination']['totalPages'] ?? null);

        $categories = $app->handle(Request::create('GET', '/api/categories'));
        $this->assertSame(200, $categories->status());
        $categoryItems = $categories->jsonData()['data']['categories'] ?? [];
        $this->assertCount(2, $categoryItems);

        $tags = $app->handle(Request::create('GET', '/api/tags'));
        $this->assertSame(200, $tags->status());
        $this->assertCount(2, $tags->jsonData()['data']['tags'] ?? []);

        $this->assertSame(404, $app->handle(Request::create('GET', '/api/posts/missing-article'))->status());
        $this->assertSame(422, $app->handle(Request::create('GET', '/api/posts', [], ['category' => '../../etc']))->status());
    }

    public function testRelatedArticlesPreferSharedCategoryOrTag(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $cat = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'Backend', 'slug' => 'backend']);
        $catId = $cat->jsonData()['data']['category']['id'] ?? 0;
        $other = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'Other', 'slug' => 'other']);
        $otherId = $other->jsonData()['data']['category']['id'] ?? 0;

        foreach ([
            ['target-post', $catId],
            ['related-post', $catId],
            ['unrelated-post', $otherId],
        ] as [$slug, $categoryId]) {
            $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
                'title' => 'Title ' . $slug,
                'slug' => $slug,
                'categoryId' => $categoryId,
                'status' => 'published',
            ]));
        }

        $target = $app->handle(Request::create('GET', '/api/posts/target-post'));
        $related = $target->jsonData()['data']['related'] ?? [];
        $this->assertCount(1, $related);
        $this->assertSame('related-post', $related[0]['slug'] ?? null);
    }

    public function testPersianUnicodeContentRoundTrips(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $created = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
            'title' => 'طراحی رابط کاربری',
            'slug' => 'persian-article',
            'excerpt' => 'خلاصه مقاله فارسی',
            'content' => $this->doc('سلام دنیا'),
            'metaTitle' => 'عنوان متا',
            'metaDescription' => 'توضیح متا',
            'status' => 'published',
        ]));
        $this->assertSame(201, $created->status());
        $this->assertSame('طراحی رابط کاربری', $created->jsonData()['data']['post']['title'] ?? null);

        $public = $app->handle(Request::create('GET', '/api/posts/persian-article'));
        $this->assertSame(200, $public->status());
        $post = $public->jsonData()['data']['post'] ?? [];
        $this->assertSame('طراحی رابط کاربری', $post['title'] ?? null);
        $this->assertSame('سلام دنیا', $post['content']['content'][0]['content'][0]['text'] ?? null);

        $search = $app->handle(Request::create('GET', '/api/posts', [], ['q' => 'رابط']));
        $this->assertSame(1, $search->jsonData()['data']['pagination']['total'] ?? null);
    }

    public function testCategoryAndTagCrudKeepsPostsIntact(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $category = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'Notes', 'slug' => 'notes']);
        $this->assertSame(201, $category->status());
        $categoryId = $category->jsonData()['data']['category']['id'] ?? 0;

        $tag = $this->adminJson($app, 'POST', '/api/admin/tags', ['name' => 'Tips', 'slug' => 'tips']);
        $tagId = $tag->jsonData()['data']['tag']['id'] ?? 0;

        $duplicateCategory = $this->adminJson($app, 'POST', '/api/admin/categories', ['name' => 'Again', 'slug' => 'notes']);
        $this->assertSame(422, $duplicateCategory->status());

        $post = $this->adminJson($app, 'POST', '/api/admin/posts', $this->postPayload([
            'slug' => 'attached-post',
            'categoryId' => $categoryId,
            'tagIds' => [$tagId],
            'status' => 'published',
        ]));
        $postId = $post->jsonData()['data']['post']['id'] ?? 0;

        $inUse = $this->adminJson($app, 'DELETE', '/api/admin/categories/' . $categoryId);
        $this->assertSame(409, $inUse->status());
        $this->assertSame(1, (int) $pdo->query('SELECT COUNT(*) FROM posts WHERE id = ' . $postId)->fetchColumn());

        $updatedCategory = $this->adminJson($app, 'PUT', '/api/admin/categories/' . $categoryId, [
            'name' => 'Notes Updated',
            'slug' => 'notes-updated',
            'description' => 'Updated',
        ]);
        $this->assertSame(200, $updatedCategory->status());
        $this->assertSame('notes-updated', $updatedCategory->jsonData()['data']['category']['slug'] ?? null);

        $deletedTag = $this->adminJson($app, 'DELETE', '/api/admin/tags/' . $tagId);
        $this->assertSame(200, $deletedTag->status());

        $remaining = count($app->handle(Request::create('GET', '/api/posts'))->jsonData()['data']['posts'] ?? []);
        $this->assertSame(1, $remaining);
        $this->assertSame(0, (int) $pdo->query('SELECT COUNT(*) FROM post_tags WHERE tag_id = ' . $tagId)->fetchColumn());

        $adminPost = $this->adminJson($app, 'GET', '/api/admin/posts/' . $postId);
        $this->assertSame(200, $adminPost->status());
        $this->assertSame([], $adminPost->jsonData()['data']['post']['tags'] ?? null);
    }

    public function testAdminListingSearchAndInvalidCategoryRejected(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $adminCategories = $app->handle(Request::create('GET', '/api/admin/categories', [], ['q' => 'a']));
        $this->assertSame(200, $adminCategories->status());

        $invalid = $app->handle(Request::create('GET', '/api/admin/categories', [], ['q' => str_repeat('x', 101)]));
        $this->assertSame(422, $invalid->status());
    }

    /**
     * @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    private function postPayload(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Sample article',
            'slug' => 'sample-article',
            'excerpt' => 'A short summary of the article.',
            'content' => $this->doc('This is the article body.'),
            'isFeatured' => false,
            'status' => 'draft',
        ], $overrides);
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
     * @param array<string, mixed>|null $payload
     */
    private function adminJson(Application $app, string $method, string $path, ?array $payload = null): Response
    {
        $token = TestDatabase::csrfToken($app);
        $request = $payload === null
            ? Request::create($method, $path, ['X-CSRF-Token' => $token])
            : TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]);

        return $app->handle($request);
    }
}
