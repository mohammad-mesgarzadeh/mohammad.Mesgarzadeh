<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\ExperienceRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\ServiceRepository;
use App\Repositories\SkillRepository;
use App\Support\Locale;

final class PortfolioService
{
    public function __construct(
        private readonly ProjectRepository $projects,
        private readonly ServiceRepository $services,
        private readonly SkillRepository $skills,
        private readonly ExperienceRepository $experiences,
        private readonly ?TranslationService $translations = null,
    ) {
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function projectCategories(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->projects->categories();
        $map = $this->publishedMap('project_category', array_map(static fn (array $r): string => (string) $r['id'], $rows), $locale);
        return array_map(function (array $row) use ($map): array {
            $payload = [
                'id' => (string) $row['id'],
                'label' => (string) $row['label'],
                'shortLabel' => (string) $row['short_label'],
                'displayOrder' => (int) $row['display_order'],
            ];
            $translation = $map[(string) $row['id']] ?? null;
            return TranslationService::merge($payload, $translation['fields'] ?? null);
        }, $rows);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicProjects(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->projects->published();
        $ids = array_map(static fn (array $r): string => (string) $r['id'], $rows);
        $map = $this->publishedMap('project', $ids, $locale);
        $faMap = $locale === Locale::DEFAULT ? $this->publishedMap('project', $ids, 'fa') : [];
        return array_map(
            fn (array $row): array => $this->localizePublicProject(
                $row,
                $map[(string) $row['id']] ?? null,
                $locale,
                isset($faMap[(string) $row['id']]),
            ),
            $rows,
        );
    }

    /**
     * @return array<string, mixed>|null
     */
    public function publicProjectBySlug(string $slug, string $locale = Locale::DEFAULT): ?array
    {
        $row = null;
        if ($locale !== Locale::DEFAULT && $this->translations !== null) {
            $entityId = $this->translations->findEntityIdBySlug('project', $slug, $locale);
            if ($entityId !== null) {
                $candidate = $this->projects->findById((int) $entityId);
                if ($candidate !== null && (string) $candidate['status'] === 'published') {
                    $row = $candidate;
                }
            }
        }
        if ($row === null) {
            $row = $this->projects->findPublishedBySlug($slug);
        }
        if ($row === null) {
            return null;
        }
        $translation = $this->translations?->repository()->findPublished('project', (string) $row['id'], $locale);
        $hasPersian = $this->translations?->repository()->findPublished('project', (string) $row['id'], 'fa') !== null;
        return $this->localizePublicProject($row, $translation, $locale, $hasPersian);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicServices(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->services->active();
        $ids = array_map(static fn (array $r): string => (string) $r['id'], $rows);
        $map = $this->publishedMap('service', $ids, $locale);
        $faMap = $locale === Locale::DEFAULT ? $this->publishedMap('service', $ids, 'fa') : [];
        return array_map(function (array $row) use ($map, $faMap, $locale): array {
            $payload = $this->serializePublicService($row);
            $translation = $map[(string) $row['id']] ?? null;
            if ($translation !== null) {
                $payload = TranslationService::merge($payload, $translation['fields']);
                $payload['language'] = 'fa';
                $payload['translationAvailable'] = true;
            } else {
                $payload['language'] = 'en';
                $payload['translationAvailable'] = $locale === Locale::DEFAULT && isset($faMap[(string) $row['id']]);
            }
            return $payload;
        }, $rows);
    }

    /**
     * @return array{groups: list<array<string, mixed>>, skills: list<array<string, mixed>>}
     */
    public function publicSkills(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->skills->publicSkills();
        $categoryIds = array_values(array_unique(array_map(static fn (array $row): string => (string) $row['category_id'], $rows)));
        $map = $this->publishedMap('skill_category', $categoryIds, $locale);
        $groups = [];
        $flat = [];
        foreach ($rows as $row) {
            $categoryId = (string) $row['category_id'];
            if (!isset($groups[$categoryId])) {
                $group = [
                    'id' => $categoryId,
                    'title' => (string) $row['category_title'],
                    'description' => (string) ($row['category_description'] ?? ''),
                    'skills' => [],
                ];
                $translation = $map[$categoryId] ?? null;
                if ($translation !== null) {
                    $group = TranslationService::merge($group, $translation['fields']);
                }
                $groups[$categoryId] = $group;
            }
            $skill = [
                'name' => (string) $row['name'],
                'slug' => (string) $row['slug'],
                'logo' => $row['icon'] === null ? '' : (string) $row['icon'],
                'icon' => $row['icon'] === null ? null : (string) $row['icon'],
                'featured' => (int) $row['featured'] === 1,
                'displayOrder' => (int) $row['display_order'],
            ];
            $groups[$categoryId]['skills'][] = $skill;
            $flat[] = $skill + ['category' => $categoryId];
        }
        return ['groups' => array_values($groups), 'skills' => $flat];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicSkillCategories(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->skills->categories();
        $map = $this->publishedMap('skill_category', array_map(static fn (array $r): string => (string) $r['id'], $rows), $locale);
        return array_map(static function (array $row) use ($map): array {
            $payload = [
                'id' => (string) $row['id'],
                'title' => (string) $row['title'],
                'description' => (string) $row['description'],
                'skillCount' => (int) ($row['skill_count'] ?? 0),
                'displayOrder' => (int) $row['display_order'],
            ];
            $translation = $map[(string) $row['id']] ?? null;
            return TranslationService::merge($payload, $translation['fields'] ?? null);
        }, $rows);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function publicExperiences(string $locale = Locale::DEFAULT): array
    {
        $rows = $this->experiences->published();
        $map = $this->publishedMap('experience', array_map(static fn (array $r): string => (string) $r['id'], $rows), $locale);
        return array_map(function (array $row) use ($map, $locale): array {
            $payload = $this->serializePublicExperience($row);
            $translation = $map[(string) $row['id']] ?? null;
            if ($translation !== null) {
                $payload = TranslationService::merge($payload, $translation['fields']);
                $payload['language'] = 'fa';
                $payload['translationAvailable'] = true;
            } else {
                $payload['language'] = 'en';
                $payload['translationAvailable'] = $locale === Locale::DEFAULT && isset($faMap[(string) $row['id']]);
            }
            return $payload;
        }, $rows);
    }

    /**
     * @param array<string, mixed> $row
     * @param array<string, mixed>|null $translation
     * @return array<string, mixed>
     */
    private function localizePublicProject(array $row, ?array $translation, string $locale, bool $hasPersian = false): array
    {
        $payload = $this->serializePublicProject($row);
        $baseSlug = (string) $payload['slug'];
        $payload['sourceSlug'] = $baseSlug;
        if ($locale !== Locale::DEFAULT && $translation !== null) {
            $payload = TranslationService::merge($payload, $translation['fields'] ?? null);
            $localizedSlug = $translation['slug'] ?? null;
            if (is_string($localizedSlug) && $localizedSlug !== '') {
                $payload['slug'] = $localizedSlug;
            }
            $payload['language'] = 'fa';
            $payload['translationAvailable'] = true;
        } else {
            $payload['language'] = 'en';
            $payload['translationAvailable'] = $locale === Locale::DEFAULT ? $hasPersian : false;
        }
        return $payload;
    }

    /**
     * @param list<string> $ids
     * @return array<string, array<string, mixed>>
     */
    private function publishedMap(string $type, array $ids, string $locale): array
    {
        if ($this->translations === null || $locale === Locale::DEFAULT) {
            return [];
        }
        return $this->translations->publishedMap($type, $ids, $locale);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializePublicProject(array $row): array
    {
        $live = $row['live_url'] === null ? null : (string) $row['live_url'];
        $github = $row['github_url'] === null ? null : (string) $row['github_url'];
        return [
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'description' => (string) $row['short_description'],
            'longDescription' => $row['description'] === null ? null : (string) $row['description'],
            'category' => (string) $row['category_id'],
            'categoryLabel' => (string) ($row['category_label'] ?? ''),
            'categoryShortLabel' => (string) ($row['category_short_label'] ?? ''),
            'featured' => (int) $row['featured'] === 1,
            'features' => $this->decodeList($row['features_json'] ?? null),
            'technologies' => $this->decodeList($row['technologies_json'] ?? null),
            'link' => $live ?? $github ?? '',
            'linkKind' => $live !== null && $live !== '' ? 'live' : 'source',
            'githubUrl' => $github,
            'liveUrl' => $live,
            'image' => $row['cover_image_url'] === null ? '' : (string) $row['cover_image_url'],
            'imageAlt' => $row['image_alt'] === null ? (string) $row['title'] : (string) $row['image_alt'],
            'imageWidth' => $row['image_width'] === null ? null : (int) $row['image_width'],
            'imageHeight' => $row['image_height'] === null ? null : (int) $row['image_height'],
            'accent' => (string) $row['accent'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializePublicService(array $row): array
    {
        return [
            'id' => (string) $row['id'],
            'number' => (string) $row['number'],
            'title' => (string) $row['title'],
            'summary' => (string) $row['summary'],
            'detailedDescription' => $row['detailed_description'] === null ? null : (string) $row['detailed_description'],
            'icon' => $row['icon'] === null ? null : (string) $row['icon'],
            'deliverables' => $this->decodeList($row['deliverables_json'] ?? null),
            'relatedProjectSlugs' => $this->decodeList($row['related_project_slugs_json'] ?? null),
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializePublicExperience(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'positionTitle' => (string) $row['position_title'],
            'organization' => (string) $row['organization'],
            'employmentType' => $row['employment_type'] === null ? null : (string) $row['employment_type'],
            'location' => $row['location'] === null ? null : (string) $row['location'],
            'description' => $row['description'] === null ? null : (string) $row['description'],
            'startDate' => (string) $row['start_date'],
            'endDate' => $row['end_date'] === null ? null : (string) $row['end_date'],
            'isCurrent' => (int) $row['is_current'] === 1,
            'technologies' => $this->decodeList($row['technologies_json'] ?? null),
            'displayOrder' => (int) $row['display_order'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializeAdminProject(array $row): array
    {
        return $this->serializePublicProject($row) + [
            'id' => (int) $row['id'],
            'status' => (string) $row['status'],
            'displayOrder' => (int) $row['display_order'],
            'metaTitle' => $row['meta_title'] === null ? null : (string) $row['meta_title'],
            'metaDescription' => $row['meta_description'] === null ? null : (string) $row['meta_description'],
            'isImported' => (int) $row['is_imported'] === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializeAdminService(array $row): array
    {
        return $this->serializePublicService($row) + [
            'isActive' => (int) $row['is_active'] === 1,
            'displayOrder' => (int) $row['display_order'],
            'isImported' => (int) $row['is_imported'] === 1,
            'contactMessageCount' => $this->services->contactUsageCount((string) $row['id']),
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializeAdminSkill(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'categoryId' => (string) $row['category_id'],
            'categoryTitle' => (string) ($row['category_title'] ?? ''),
            'icon' => $row['icon'] === null ? null : (string) $row['icon'],
            'logo' => $row['icon'] === null ? '' : (string) $row['icon'],
            'displayOrder' => (int) $row['display_order'],
            'featured' => (int) $row['featured'] === 1,
            'isActive' => (int) $row['is_active'] === 1,
            'isImported' => (int) $row['is_imported'] === 1,
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    public function serializeAdminExperience(array $row): array
    {
        return $this->serializePublicExperience($row) + [
            'status' => (string) $row['status'],
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }

    /**
     * @return list<string>
     */
    private function decodeList(mixed $value): array
    {
        if (is_array($value)) {
            return array_values(array_map(static fn (mixed $item): string => (string) $item, $value));
        }
        if (!is_string($value) || $value === '') {
            return [];
        }
        $decoded = json_decode($value, true);
        return is_array($decoded) ? array_values(array_map(static fn (mixed $item): string => (string) $item, $decoded)) : [];
    }
}
