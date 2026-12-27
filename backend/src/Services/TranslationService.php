<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Repositories\TranslationRepository;
use App\Support\Locale;
use PDO;

final class TranslationService
{
    public const TYPES = [
        'post',
        'project',
        'service',
        'skill_category',
        'experience',
        'project_category',
        'category',
        'tag',
        'media',
        'profile',
        'settings',
    ];

    /** @var array<string, list<string>> */
    private const FIELDS = [
        'post' => ['title', 'excerpt', 'content', 'metaTitle', 'metaDescription'],
        'project' => ['title', 'description', 'longDescription', 'features', 'imageAlt', 'metaTitle', 'metaDescription'],
        'service' => ['title', 'summary', 'detailedDescription', 'deliverables'],
        'skill_category' => ['title', 'description'],
        'experience' => ['positionTitle', 'organization', 'employmentType', 'location', 'description'],
        'project_category' => ['label', 'shortLabel'],
        'category' => ['name', 'description'],
        'tag' => ['name'],
        'media' => ['altText', 'caption'],
        'profile' => ['professionalTitle', 'shortBio', 'biography', 'location'],
        'settings' => [
            'websiteDescription',
            'footerDescription',
            'copyrightText',
            'defaultTitle',
            'defaultDescription',
            'ogSiteName',
        ],
    ];

    /** @var array<string, string> */
    private const TABLES = [
        'post' => 'posts',
        'project' => 'projects',
        'service' => 'services',
        'skill_category' => 'skill_categories',
        'experience' => 'experiences',
        'project_category' => 'project_categories',
        'category' => 'categories',
        'tag' => 'tags',
        'media' => 'media',
    ];

    /** @var array<string, list<string>> */
    private const LIST_FIELDS = [
        'project' => ['features'],
        'service' => ['deliverables'],
    ];

    private const SLUG_TYPES = ['post', 'project', 'category', 'tag'];

    private const SLUG_PATTERN = '/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u';

    public function __construct(
        private readonly TranslationRepository $translations,
        private readonly PDO $pdo,
    ) {
    }

    public function repository(): TranslationRepository
    {
        return $this->translations;
    }

    /**
     * @return array<string, mixed>
     */
    public function adminTranslations(string $type, string $id, string $baseLanguage = 'en'): array
    {
        $type = $this->assertType($type);
        $this->assertEntityExists($type, $id);
        $rows = [];
        foreach ($this->translations->allForEntity($type, $id) as $row) {
            $rows[$row['locale']] = $row;
        }
        $persian = $rows['fa'] ?? null;
        return [
            'entityType' => $type,
            'entityId' => $id,
            'baseLanguage' => $baseLanguage,
            'allowedFields' => self::FIELDS[$type],
            'allowSlug' => in_array($type, self::SLUG_TYPES, true),
            'translation' => $persian,
            'status' => $persian === null ? 'missing' : (string) $persian['status'],
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function save(string $type, string $id, array $payload): array
    {
        $type = $this->assertType($type);
        $this->assertEntityExists($type, $id);

        $locale = Locale::normalize($payload['locale'] ?? 'fa');
        if ($locale !== 'fa') {
            throw new ValidationException(['locale' => 'Only the Persian (fa) locale can be saved as a translation.']);
        }

        $status = $payload['status'] ?? 'draft';
        if (!in_array($status, ['draft', 'published'], true)) {
            throw new ValidationException(['status' => 'Translation status must be draft or published.']);
        }

        $rawFields = $payload['fields'] ?? [];
        if (!is_array($rawFields)) {
            throw new ValidationException(['fields' => 'Translation fields must be an object.']);
        }

        $allowed = self::FIELDS[$type];
        $fields = [];
        $errors = [];
        foreach ($rawFields as $key => $value) {
            if (!is_string($key) || !in_array($key, $allowed, true)) {
                continue;
            }
            if ($value === null || $value === '') {
                continue;
            }
            if (in_array($key, self::LIST_FIELDS[$type] ?? [], true)) {
                if (!is_array($value)) {
                    $errors[$key] = 'This field must be a list.';
                    continue;
                }
                $items = [];
                foreach ($value as $item) {
                    if (!is_string($item)) {
                        continue;
                    }
                    $trimmed = trim($item);
                    if ($trimmed !== '' && mb_strlen($trimmed) <= 500) {
                        $items[] = $trimmed;
                    }
                }
                $fields[$key] = $items;
                continue;
            }
            if ($type === 'post' && $key === 'content') {
                if (!is_array($value)) {
                    $errors[$key] = 'Content must be a valid editor document.';
                    continue;
                }
                $encoded = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                if ($encoded === false || strlen($encoded) > 262144) {
                    $errors[$key] = 'Content is too large.';
                    continue;
                }
                $fields[$key] = $value;
                continue;
            }
            if (!is_string($value)) {
                $errors[$key] = 'This field must be text.';
                continue;
            }
            $trimmed = trim($value);
            $limit = $key === 'content' ? 200000 : 5000;
            if (mb_strlen($trimmed) > $limit) {
                $errors[$key] = 'This field is too long.';
                continue;
            }
            $fields[$key] = $trimmed;
        }

        // A published translation needs a title/name/label where the entity uses one.
        if ($status === 'published') {
            $titleKey = match ($type) {
                'category', 'tag' => 'name',
                'project_category' => 'label',
                'experience' => 'positionTitle',
                'profile', 'settings', 'media' => null,
                default => 'title',
            };
            if ($titleKey !== null && ($fields[$titleKey] ?? '') === '') {
                $errors[$titleKey] = 'This field is required before publishing.';
            }
            if ($type === 'post' && !isset($fields['content'])) {
                $errors['content'] = 'Content is required before publishing.';
            }
        }

        $slug = null;
        if (in_array($type, self::SLUG_TYPES, true)) {
            $rawSlug = isset($payload['slug']) && is_string($payload['slug']) ? trim($payload['slug']) : '';
            if ($rawSlug !== '') {
                if (mb_strlen($rawSlug) > 200 || preg_match(self::SLUG_PATTERN, $rawSlug) !== 1) {
                    $errors['slug'] = 'Slug may only contain letters, numbers, and single hyphens.';
                } elseif ($this->slugCollides($type, $id, $rawSlug)) {
                    $errors['slug'] = 'This localized slug is already in use.';
                } else {
                    $slug = $rawSlug;
                }
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        $row = $this->translations->upsert($type, $id, $locale, $status, $slug, $fields);
        return [
            'entityType' => $type,
            'entityId' => $id,
            'translation' => $row,
            'status' => $status,
        ];
    }

    /**
     * Published translation fields for an entity, or null when unavailable.
     *
     * @return array<string, mixed>|null
     */
    public function publishedFields(string $type, string $id, string $locale): ?array
    {
        if ($locale === Locale::DEFAULT) {
            return null;
        }
        $row = $this->translations->findPublished($type, $id, $locale);
        return $row === null ? null : $row['fields'];
    }

    /**
     * @param list<string> $ids
     * @return array<string, array<string, mixed>>
     */
    public function publishedMap(string $type, array $ids, string $locale): array
    {
        if ($locale === Locale::DEFAULT || $ids === []) {
            return [];
        }
        return $this->translations->publishedForEntities($type, array_values(array_unique($ids)), $locale);
    }

    public function findEntityIdBySlug(string $type, string $slug, string $locale): ?string
    {
        if ($locale === Locale::DEFAULT) {
            return null;
        }
        return $this->translations->findEntityIdBySlug($type, $slug, $locale);
    }

    private function assertType(string $type): string
    {
        if (!in_array($type, self::TYPES, true)) {
            throw new ValidationException(['type' => 'Unsupported translation entity type.']);
        }
        return $type;
    }

    private function assertEntityExists(string $type, string $id): void
    {
        if ($type === 'profile') {
            if ($id !== '1') {
                throw new HttpException(404, 'not_found', 'The requested resource was not found.');
            }
            return;
        }
        if ($type === 'settings') {
            if (!in_array($id, ['identity', 'seo'], true)) {
                throw new ValidationException(['id' => 'Settings translation id must be identity or seo.']);
            }
            return;
        }
        $table = self::TABLES[$type] ?? null;
        if ($table === null) {
            throw new ValidationException(['type' => 'Unsupported translation entity type.']);
        }
        // Table names are drawn from a fixed allowlist above, never from input.
        $statement = $this->pdo->prepare("SELECT 1 FROM {$table} WHERE id = :id LIMIT 1");
        $statement->execute([':id' => $id]);
        if ($statement->fetchColumn() === false) {
            throw new HttpException(404, 'not_found', 'The requested resource was not found.');
        }
    }

    private function slugCollides(string $type, string $entityId, string $slug): bool
    {
        if ($this->translations->slugExists($type, 'fa', $slug, $entityId)) {
            return true;
        }
        $table = self::TABLES[$type] ?? null;
        if ($table === null) {
            return false;
        }
        $statement = $this->pdo->prepare("SELECT 1 FROM {$table} WHERE slug = :slug AND id <> :id LIMIT 1");
        $statement->execute([':slug' => $slug, ':id' => $entityId]);
        return $statement->fetchColumn() !== false;
    }

    /**
     * Merge allowlisted translated values over an English base payload.
     *
     * @param array<string, mixed> $base
     * @param array<string, mixed>|null $fields
     * @return array<string, mixed>
     */
    public static function merge(array $base, ?array $fields): array
    {
        if ($fields === null) {
            return $base;
        }
        foreach ($fields as $key => $value) {
            if (is_string($key)) {
                $base[$key] = $value;
            }
        }
        return $base;
    }
}
