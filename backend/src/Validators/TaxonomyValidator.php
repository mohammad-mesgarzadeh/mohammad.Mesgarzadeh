<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class TaxonomyValidator
{
    /**
     * @param array<string, mixed> $payload
     * @return array{name: string, slug: string, description: ?string}
     */
    public function validateCategory(array $payload): array
    {
        $errors = [];
        $name = $this->name($payload, 120, $errors);
        $slug = $this->slug($payload, $errors);
        $description = $this->description($payload, $errors);

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return ['name' => $name, 'slug' => $slug, 'description' => $description];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array{name: string, slug: string}
     */
    public function validateTag(array $payload): array
    {
        $errors = [];
        $name = $this->name($payload, 80, $errors);
        $slug = $this->slug($payload, $errors);

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return ['name' => $name, 'slug' => $slug];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function name(array $payload, int $max, array &$errors): string
    {
        $name = isset($payload['name']) && is_string($payload['name']) ? trim($payload['name']) : '';
        if ($name === '') {
            $errors['name'] = 'Please enter a name.';
        } elseif (mb_strlen($name, 'UTF-8') > $max) {
            $errors['name'] = 'Name must be ' . $max . ' characters or fewer.';
        }
        return $name;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function slug(array $payload, array &$errors): string
    {
        $slug = isset($payload['slug']) && is_string($payload['slug']) ? trim($payload['slug']) : '';
        if ($slug === '') {
            $errors['slug'] = 'Please enter a slug.';
        } elseif (!ValidationRules::isValidSlug($slug)) {
            $errors['slug'] = 'Slug may contain letters, numbers, and single hyphens only.';
        }
        return $slug;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function description(array $payload, array &$errors): ?string
    {
        if (!array_key_exists('description', $payload) || $payload['description'] === null) {
            return null;
        }
        if (!is_string($payload['description'])) {
            $errors['description'] = 'Description must be text.';
            return null;
        }
        $trimmed = trim($payload['description']);
        if (mb_strlen($trimmed, 'UTF-8') > 500) {
            $errors['description'] = 'Description must be 500 characters or fewer.';
        }
        return $trimmed === '' ? null : $trimmed;
    }
}
