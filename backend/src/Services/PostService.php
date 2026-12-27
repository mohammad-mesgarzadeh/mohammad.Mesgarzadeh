<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Repositories\CategoryRepository;
use App\Repositories\PostRepository;
use App\Repositories\TagRepository;
use App\Support\Locale;
use App\Support\ReadingTime;
use App\Validators\PostValidator;

final class PostService
{
    public function __construct(
        private readonly PostRepository $posts,
        private readonly CategoryRepository $categories,
        private readonly TagRepository $tags,
        private readonly PostValidator $validator,
        private readonly ?TranslationService $translations = null,
    ) {
    }

    /**
     * @param array{search: ?string, category: ?string, tag: ?string, featured: ?bool, sort: string, page: int, perPage: int} $filters
     * @return array{posts: list<array<string, mixed>>, total: int}
     */
    public function listPublic(array $filters, string $locale = Locale::DEFAULT): array
    {
        $result = $this->posts->paginatePublic($filters);
        $map = $this->publishedMap('post', $result['items'], $locale);
        return [
            'posts' => array_map(
                fn (array $row): array => $this->serializePublicSummary($this->localizeRow($row, $map[(string) $row['id']] ?? null, $locale)),
                $result['items'],
            ),
            'total' => $result['total'],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findPublicBySlug(string $slug, string $locale = Locale::DEFAULT): ?array
    {
        $row = $this->findPublicRowBySlug($slug, $locale);
        if ($row === null) {
            return null;
        }
        $translation = $this->translationForRow('post', $row, $locale);
        return $this->serializePublicDetail($this->localizeRow($row, $translation, $locale));
    }

    /**
     * @return array{post: array<string, mixed>, related: list<array<string, mixed>>}|null
     */
    public function publicPostWithRelated(string $slug, string $locale = Locale::DEFAULT): ?array
    {
        $row = $this->findPublicRowBySlug($slug, $locale);
        if ($row === null) {
            return null;
        }
        $translation = $this->translationForRow('post', $row, $locale);
        $localized = $this->localizeRow($row, $translation, $locale);
        return [
            'post' => $this->serializePublicDetail($localized),
            'related' => $this->relatedPublic($row, $locale),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicCategories(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->categories->listPublic();
        $map = $this->publishedMap('category', $rows, $locale);
        return array_map(static function (array $row) use ($map): array {
            $payload = [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'slug' => (string) $row['slug'],
                'description' => $row['description'] === null ? null : (string) $row['description'],
                'postCount' => (int) $row['post_count'],
            ];
            return TranslationService::merge($payload, $map[(string) $row['id']]['fields'] ?? null);
        }, $rows);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicTags(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->tags->listPublic();
        $map = $this->publishedMap('tag', $rows, $locale);
        return array_map(static function (array $row) use ($map): array {
            $payload = [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'slug' => (string) $row['slug'],
                'postCount' => (int) $row['post_count'],
            ];
            return TranslationService::merge($payload, $map[(string) $row['id']]['fields'] ?? null);
        }, $rows);
    }

    /**
     * @param array<string, mixed> $row
     * @return list<array<string, mixed>>
     */
    public function relatedPublic(array $row, string $locale = Locale::DEFAULT): array
    {
        $tagIds = array_map(static fn (array $tag): int => (int) $tag['id'], $row['tags'] ?? []);
        $related = $this->posts->relatedPosts(
            (int) $row['id'],
            $row['category_id'] !== null ? (int) $row['category_id'] : null,
            $tagIds,
            3,
        );
        $map = $this->publishedMap('post', $related, $locale);
        return array_map(
            fn (array $item): array => $this->serializePublicSummary($this->localizeRow($item, $map[(string) $item['id']] ?? null, $locale)),
            $related,
        );
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findPublicRowBySlug(string $slug, string $locale = Locale::DEFAULT): ?array
    {
        if ($locale !== Locale::DEFAULT && $this->translations !== null) {
            $entityId = $this->translations->findEntityIdBySlug('post', $slug, $locale);
            if ($entityId !== null) {
                $row = $this->posts->findById((int) $entityId);
                if ($row !== null && (string) $row['status'] === 'published') {
                    return $row;
                }
            }
        }
        return $this->posts->findPublishedBySlug($slug);
    }

    /**
     * @param array{search: ?string, status: ?string, categoryId: ?int, tagId: ?int, sort: string, page: int, perPage: int} $filters
     * @return array{posts: list<array<string, mixed>>, total: int}
     */
    public function listAdmin(array $filters): array
    {
        $result = $this->posts->paginateAdmin($filters);
        return [
            'posts' => array_map(fn (array $row): array => $this->serializeAdminSummary($row), $result['items']),
            'total' => $result['total'],
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function create(array $payload): array
    {
        $data = $this->validator->validate($payload);
        $errors = [];
        if ($this->posts->existsBySlug((string) $data['slug'])) {
            $errors['slug'] = 'This slug is already in use.';
        }
        $this->validateRelations($data['category_id'], $data['tag_ids'], $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        $status = $data['status'] ?? 'draft';
        $now = gmdate('Y-m-d H:i:s');
        $postId = $this->posts->createPost([
            'title' => $data['title'],
            'slug' => $data['slug'],
            'excerpt' => $data['excerpt'],
            'content_json' => $this->encodeContent($data['content']),
            'cover_image_url' => $data['cover_image_url'],
            'status' => $status,
            'is_featured' => $data['is_featured'] ? 1 : 0,
            'category_id' => $data['category_id'],
            'meta_title' => $data['meta_title'],
            'meta_description' => $data['meta_description'],
            'published_at' => $status === 'published' ? $now : null,
            'created_at' => $now,
            'updated_at' => $now,
        ], $data['tag_ids']);

        return $this->requireAdmin($postId);
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function update(int $id, array $payload): array
    {
        $this->requireRow($id);
        $data = $this->validator->validate($payload);
        $errors = [];
        if ($this->posts->existsBySlug((string) $data['slug'], $id)) {
            $errors['slug'] = 'This slug is already in use.';
        }
        $this->validateRelations($data['category_id'], $data['tag_ids'], $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        $this->posts->updatePost($id, [
            'title' => $data['title'],
            'slug' => $data['slug'],
            'excerpt' => $data['excerpt'],
            'content_json' => $this->encodeContent($data['content']),
            'cover_image_url' => $data['cover_image_url'],
            'is_featured' => $data['is_featured'] ? 1 : 0,
            'category_id' => $data['category_id'],
            'meta_title' => $data['meta_title'],
            'meta_description' => $data['meta_description'],
            'updated_at' => gmdate('Y-m-d H:i:s'),
        ], $data['tag_ids']);

        return $this->requireAdmin($id);
    }

    /**
     * @return array<string, mixed>
     */
    public function changeStatus(int $id, string $status): array
    {
        $row = $this->requireRow($id);
        if (!in_array($status, PostValidator::STATUSES, true)) {
            throw new ValidationException(['status' => 'Status must be draft, published, or archived.']);
        }
        if ((string) $row['status'] === $status) {
            return $this->serializeAdmin($row);
        }

        $publishedAt = null;
        if ($status === 'published' && (string) $row['status'] !== 'published') {
            $publishedAt = gmdate('Y-m-d H:i:s');
        }
        $this->posts->updateStatus($id, $status, $publishedAt);

        return $this->requireAdmin($id);
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findAdmin(int $id): ?array
    {
        $row = $this->posts->findById($id);
        return $row === null ? null : $this->serializeAdmin($row);
    }

    /**
     * @return array<string, mixed>
     */
    public function requireAdmin(int $id): array
    {
        $row = $this->posts->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }
        return $this->serializeAdmin($row);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function exportPublished(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->posts->publishedForExport();
        $map = $this->publishedMap('post', $rows, $locale);
        return array_map(
            fn (array $row): array => $this->serializePublicDetail($this->localizeRow($row, $map[(string) $row['id']] ?? null, $locale)),
            $rows,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function serializeAdminSummary(array $row): array
    {
        $full = $this->serializeAdmin($row);
        unset($full['content']);
        return $full;
    }

    /**
     * @return array<string, mixed>
     */
    public function serializeAdmin(array $row): array
    {
        $content = $this->decodeContent($row['content_json'] ?? null);
        return [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'slug' => (string) $row['slug'],
            'excerpt' => $row['excerpt'] === null ? null : (string) $row['excerpt'],
            'content' => $content,
            'coverImageUrl' => $row['cover_image_url'] === null ? null : (string) $row['cover_image_url'],
            'status' => (string) $row['status'],
            'isFeatured' => (int) $row['is_featured'] === 1,
            'category' => $this->categoryPayload($row, true),
            'tags' => $this->tagPayload($row, true),
            'metaTitle' => $row['meta_title'] === null ? null : (string) $row['meta_title'],
            'metaDescription' => $row['meta_description'] === null ? null : (string) $row['meta_description'],
            'publishedAt' => $row['published_at'] === null ? null : (string) $row['published_at'],
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
            'readingMinutes' => ReadingTime::minutes($content),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializePublicSummary(array $row): array
    {
        $content = $this->decodeContent($row['content_json'] ?? null);
        return [
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'excerpt' => $row['excerpt'] === null ? null : (string) $row['excerpt'],
            'coverImageUrl' => $row['cover_image_url'] === null ? null : (string) $row['cover_image_url'],
            'category' => $this->categoryPayload($row, false),
            'tags' => $this->tagPayload($row, false),
            'isFeatured' => (int) $row['is_featured'] === 1,
            'publishedAt' => $row['published_at'] === null ? null : (string) $row['published_at'],
            'readingMinutes' => ReadingTime::minutes($content),
            'sourceSlug' => (string) ($row['_base_slug'] ?? $row['slug']),
            'language' => (string) ($row['_language'] ?? 'en'),
            'translationAvailable' => (bool) ($row['_translated'] ?? true),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function serializePublicDetail(array $row): array
    {
        $summary = $this->serializePublicSummary($row);
        return array_merge($summary, [
            'content' => $this->decodeContent($row['content_json'] ?? null),
            'metaTitle' => $row['meta_title'] === null ? null : (string) $row['meta_title'],
            'metaDescription' => $row['meta_description'] === null ? null : (string) $row['meta_description'],
            'updatedAt' => (string) $row['updated_at'],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function requireRow(int $id): array
    {
        $row = $this->posts->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }
        return $row;
    }

    /**
     * @param list<int> $tagIds
     * @param array<string, string> $errors
     */
    private function validateRelations(?int $categoryId, array $tagIds, array &$errors): void
    {
        if ($categoryId !== null && !$this->categories->exists($categoryId)) {
            $errors['categoryId'] = 'Selected category does not exist.';
        }
        if ($tagIds !== []) {
            $found = $this->tags->findByIds($tagIds);
            if (count($found) !== count($tagIds)) {
                $errors['tagIds'] = 'One or more selected tags do not exist.';
            }
        }
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>|null
     */
    private function categoryPayload(array $row, bool $withId): ?array
    {
        if (!array_key_exists('category_id', $row) || $row['category_id'] === null || $row['category_id'] === '') {
            return null;
        }
        $payload = [
            'name' => (string) ($row['category_name'] ?? ''),
            'slug' => (string) ($row['category_slug'] ?? ''),
        ];
        if ($withId) {
            $payload = ['id' => (int) $row['category_id']] + $payload;
        }
        return $payload;
    }

    /**
     * @param array<string, mixed> $row
     * @return list<array<string, mixed>>
     */
    private function tagPayload(array $row, bool $withId): array
    {
        $tags = [];
        foreach ($row['tags'] ?? [] as $tag) {
            $payload = ['name' => (string) $tag['name'], 'slug' => (string) $tag['slug']];
            if ($withId) {
                $payload = ['id' => (int) $tag['id']] + $payload;
            }
            $tags[] = $payload;
        }
        return $tags;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function publishedMap(string $type, array $rows, string $locale): array
    {
        if ($this->translations === null || $locale === Locale::DEFAULT) {
            return [];
        }
        $ids = array_map(static fn (array $row): string => (string) ($row['id'] ?? ''), $rows);
        return $this->translations->publishedMap($type, $ids, $locale);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>|null
     */
    private function translationForRow(string $type, array $row, string $locale): ?array
    {
        if ($this->translations === null || $locale === Locale::DEFAULT || !isset($row['id'])) {
            return null;
        }
        return $this->translations->repository()->findPublished($type, (string) $row['id'], $locale);
    }

    /**
     * @param array<string, mixed> $row
     * @param array<string, mixed>|null $translation
     * @return array<string, mixed>
     */
    private function localizeRow(array $row, ?array $translation, string $locale): array
    {
        $row['_base_slug'] = (string) ($row['slug'] ?? '');
        if ($locale !== Locale::DEFAULT && $translation !== null) {
            $fields = $translation['fields'] ?? [];
            foreach (['title', 'excerpt', 'metaTitle', 'metaDescription'] as $key) {
                if (isset($fields[$key]) && is_string($fields[$key])) {
                    $row[$key] = $fields[$key];
                }
            }
            foreach (['meta_title' => 'metaTitle', 'meta_description' => 'metaDescription'] as $column => $key) {
                if (isset($fields[$key]) && is_string($fields[$key])) {
                    $row[$column] = $fields[$key];
                }
            }
            if (isset($fields['content']) && is_array($fields['content'])) {
                $row['content_json'] = json_encode($fields['content'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }
            if (isset($translation['slug']) && is_string($translation['slug']) && $translation['slug'] !== '') {
                $row['slug'] = $translation['slug'];
            }
            $row['_language'] = 'fa';
            $row['_translated'] = true;
        } else {
            $row['_language'] = 'en';
            $row['_translated'] = $locale === Locale::DEFAULT;
        }
        return $row;
    }

    /**
     * @param array<string, mixed> $content
     */
    private function encodeContent(array $content): string
    {
        return json_encode($content, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }

    /**
     * @return array<string, mixed>
     */
    private function decodeContent(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }
        if (!is_string($value) || $value === '') {
            return ['type' => 'doc', 'content' => []];
        }
        $decoded = json_decode($value, true);
        return is_array($decoded) ? $decoded : ['type' => 'doc', 'content' => []];
    }
}
