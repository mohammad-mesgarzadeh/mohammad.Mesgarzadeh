<?php

declare(strict_types=1);

namespace App\Services;

use PDO;
use RuntimeException;
use Throwable;

final class BaselineContentImporter
{
    public const IMPORT_KEY = 'portfolio-baseline-v1';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array<string, mixed> $manifest
     * @return array<string, mixed>
     */
    public function import(array $manifest): array
    {
        $existing = $this->pdo->prepare('SELECT import_key, imported_at FROM content_imports WHERE import_key = :key LIMIT 1');
        $existing->execute([':key' => self::IMPORT_KEY]);
        $already = $existing->fetch();
        if ($already !== false) {
            return [
                'status' => 'skipped',
                'message' => 'Baseline portfolio content was already imported.',
                'importedAt' => (string) $already['imported_at'],
                'created' => ['projectCategories' => 0, 'projects' => 0, 'services' => 0, 'skillCategories' => 0, 'skills' => 0, 'experiences' => 0],
                'skipped' => [],
            ];
        }

        $now = gmdate('Y-m-d H:i:s');
        $created = ['projectCategories' => 0, 'projects' => 0, 'services' => 0, 'skillCategories' => 0, 'skills' => 0, 'experiences' => 0];
        $skipped = [];

        $this->pdo->beginTransaction();
        try {
            foreach ($manifest['projectCategories'] ?? [] as $category) {
                $id = (string) ($category['id'] ?? '');
                if ($id === '' || $this->rowExists('project_categories', 'id', $id)) {
                    $skipped[] = 'project_categories:' . $id;
                    continue;
                }
                $this->pdo->prepare('INSERT INTO project_categories (id, label, short_label, display_order, created_at, updated_at) VALUES (:id, :label, :short_label, :display_order, :created_at, :updated_at)')
                    ->execute([
                        ':id' => $id,
                        ':label' => (string) ($category['label'] ?? $id),
                        ':short_label' => (string) ($category['shortLabel'] ?? ($category['label'] ?? $id)),
                        ':display_order' => (int) ($category['displayOrder'] ?? 0),
                        ':created_at' => $now,
                        ':updated_at' => $now,
                    ]);
                $created['projectCategories']++;
            }

            foreach ($manifest['projects'] ?? [] as $project) {
                $slug = (string) ($project['slug'] ?? '');
                if ($slug === '' || $this->rowExists('projects', 'slug', $slug)) {
                    $skipped[] = 'projects:' . $slug;
                    continue;
                }
                $this->pdo->prepare(
                    'INSERT INTO projects (title, slug, short_description, description, category_id, features_json, technologies_json, github_url, live_url, cover_image_url, image_alt, image_width, image_height, accent, featured, status, display_order, meta_title, meta_description, is_imported, created_at, updated_at)
                     VALUES (:title, :slug, :short_description, :description, :category_id, :features_json, :technologies_json, :github_url, :live_url, :cover_image_url, :image_alt, :image_width, :image_height, :accent, :featured, :status, :display_order, :meta_title, :meta_description, 1, :created_at, :updated_at)',
                )->execute([
                    ':title' => (string) $project['title'],
                    ':slug' => $slug,
                    ':short_description' => (string) $project['shortDescription'],
                    ':description' => $project['description'] ?? null,
                    ':category_id' => (string) $project['categoryId'],
                    ':features_json' => json_encode($project['features'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':technologies_json' => json_encode($project['technologies'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':github_url' => $project['githubUrl'] ?? null,
                    ':live_url' => $project['liveUrl'] ?? null,
                    ':cover_image_url' => $project['coverImageUrl'] ?? null,
                    ':image_alt' => $project['imageAlt'] ?? null,
                    ':image_width' => $project['imageWidth'] ?? null,
                    ':image_height' => $project['imageHeight'] ?? null,
                    ':accent' => (string) ($project['accent'] ?? 'terracotta'),
                    ':featured' => !empty($project['featured']) ? 1 : 0,
                    ':status' => 'published',
                    ':display_order' => (int) ($project['displayOrder'] ?? 0),
                    ':meta_title' => $project['metaTitle'] ?? null,
                    ':meta_description' => $project['metaDescription'] ?? null,
                    ':created_at' => $now,
                    ':updated_at' => $now,
                ]);
                $created['projects']++;
            }

            foreach ($manifest['services'] ?? [] as $service) {
                $id = (string) ($service['id'] ?? '');
                if ($id === '' || $this->rowExists('services', 'id', $id)) {
                    $skipped[] = 'services:' . $id;
                    continue;
                }
                $this->pdo->prepare(
                    'INSERT INTO services (id, number, title, summary, detailed_description, icon, deliverables_json, related_project_slugs_json, display_order, is_active, is_imported, created_at, updated_at)
                     VALUES (:id, :number, :title, :summary, :detailed_description, :icon, :deliverables_json, :related_json, :display_order, :is_active, 1, :created_at, :updated_at)',
                )->execute([
                    ':id' => $id,
                    ':number' => (string) ($service['number'] ?? '01'),
                    ':title' => (string) ($service['title'] ?? $id),
                    ':summary' => (string) ($service['summary'] ?? ''),
                    ':detailed_description' => $service['detailedDescription'] ?? null,
                    ':icon' => $service['icon'] ?? null,
                    ':deliverables_json' => json_encode($service['deliverables'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':related_json' => json_encode($service['relatedProjectSlugs'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':display_order' => (int) ($service['displayOrder'] ?? 0),
                    ':is_active' => !empty($service['isActive']) ? 1 : 0,
                    ':created_at' => $now,
                    ':updated_at' => $now,
                ]);
                $created['services']++;
            }

            foreach ($manifest['skillCategories'] ?? [] as $category) {
                $id = (string) ($category['id'] ?? '');
                if ($id === '' || $this->rowExists('skill_categories', 'id', $id)) {
                    $skipped[] = 'skill_categories:' . $id;
                    continue;
                }
                $this->pdo->prepare('INSERT INTO skill_categories (id, title, description, display_order, created_at, updated_at) VALUES (:id, :title, :description, :display_order, :created_at, :updated_at)')
                    ->execute([
                        ':id' => $id,
                        ':title' => (string) ($category['title'] ?? $id),
                        ':description' => (string) ($category['description'] ?? ''),
                        ':display_order' => (int) ($category['displayOrder'] ?? 0),
                        ':created_at' => $now,
                        ':updated_at' => $now,
                    ]);
                $created['skillCategories']++;
            }

            foreach ($manifest['skills'] ?? [] as $skill) {
                $slug = (string) ($skill['slug'] ?? '');
                if ($slug === '' || $this->rowExists('skills', 'slug', $slug)) {
                    $skipped[] = 'skills:' . $slug;
                    continue;
                }
                $this->pdo->prepare(
                    'INSERT INTO skills (name, slug, category_id, icon, display_order, featured, is_active, is_imported, created_at, updated_at)
                     VALUES (:name, :slug, :category_id, :icon, :display_order, :featured, :is_active, 1, :created_at, :updated_at)',
                )->execute([
                    ':name' => (string) ($skill['name'] ?? $slug),
                    ':slug' => $slug,
                    ':category_id' => (string) ($skill['categoryId'] ?? ''),
                    ':icon' => $skill['icon'] ?? null,
                    ':display_order' => (int) ($skill['displayOrder'] ?? 0),
                    ':featured' => !empty($skill['featured']) ? 1 : 0,
                    ':is_active' => !isset($skill['isActive']) || !empty($skill['isActive']) ? 1 : 0,
                    ':created_at' => $now,
                    ':updated_at' => $now,
                ]);
                $created['skills']++;
            }

            foreach ($manifest['experiences'] ?? [] as $experience) {
                $title = (string) ($experience['positionTitle'] ?? '');
                $organization = (string) ($experience['organization'] ?? '');
                if ($title === '' || $organization === '') {
                    continue;
                }
                $duplicate = $this->pdo->prepare('SELECT 1 FROM experiences WHERE position_title = :title AND organization = :organization AND start_date = :start LIMIT 1');
                $duplicate->execute([
                    ':title' => $title,
                    ':organization' => $organization,
                    ':start' => (string) ($experience['startDate'] ?? ''),
                ]);
                if ($duplicate->fetchColumn() !== false) {
                    $skipped[] = 'experiences:' . $title;
                    continue;
                }
                $this->pdo->prepare(
                    'INSERT INTO experiences (position_title, organization, employment_type, location, description, start_date, end_date, is_current, technologies_json, display_order, status, created_at, updated_at)
                     VALUES (:position_title, :organization, :employment_type, :location, :description, :start_date, :end_date, :is_current, :technologies_json, :display_order, :status, :created_at, :updated_at)',
                )->execute([
                    ':position_title' => $title,
                    ':organization' => $organization,
                    ':employment_type' => $experience['employmentType'] ?? null,
                    ':location' => $experience['location'] ?? null,
                    ':description' => $experience['description'] ?? null,
                    ':start_date' => (string) ($experience['startDate'] ?? gmdate('Y-m-d')),
                    ':end_date' => $experience['endDate'] ?? null,
                    ':is_current' => !empty($experience['isCurrent']) ? 1 : 0,
                    ':technologies_json' => json_encode($experience['technologies'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':display_order' => (int) ($experience['displayOrder'] ?? 0),
                    ':status' => (string) ($experience['status'] ?? 'published'),
                    ':created_at' => $now,
                    ':updated_at' => $now,
                ]);
                $created['experiences']++;
            }

            $this->pdo->prepare('INSERT INTO content_imports (import_key, source, schema_version, result_json, imported_at) VALUES (:key, :source, :schema_version, :result_json, :imported_at)')
                ->execute([
                    ':key' => self::IMPORT_KEY,
                    ':source' => (string) ($manifest['source'] ?? 'portfolio-baseline.json'),
                    ':schema_version' => (int) ($manifest['schemaVersion'] ?? 1),
                    ':result_json' => json_encode(['created' => $created, 'skipped' => $skipped], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    ':imported_at' => $now,
                ]);

            $this->pdo->commit();
        } catch (Throwable $exception) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $exception;
        }

        return [
            'status' => 'imported',
            'message' => 'Baseline portfolio content imported.',
            'importedAt' => $now,
            'created' => $created,
            'skipped' => $skipped,
        ];
    }

    private function rowExists(string $table, string $column, string $value): bool
    {
        $allowed = ['project_categories' => 'id', 'projects' => 'slug', 'services' => 'id', 'skill_categories' => 'id', 'skills' => 'slug'];
        if (!isset($allowed[$table]) || $allowed[$table] !== $column) {
            throw new RuntimeException('Unsupported baseline lookup.');
        }
        $statement = $this->pdo->prepare('SELECT 1 FROM ' . $table . ' WHERE ' . $column . ' = :value LIMIT 1');
        $statement->execute([':value' => $value]);
        return $statement->fetchColumn() !== false;
    }
}
