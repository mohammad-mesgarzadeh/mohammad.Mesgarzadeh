<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class SkillValidator
{
    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validateSkill(array $payload): array
    {
        $errors = [];
        $name = $this->requiredText($payload, 'name', 160, $errors, 'Name');
        $slug = $this->requiredText($payload, 'slug', 160, $errors, 'Slug');
        if ($slug !== '' && !ValidationRules::isValidSlug($slug)) {
            $errors['slug'] = 'Slug may contain letters, numbers, and single hyphens only.';
        }
        $categoryId = $this->requiredText($payload, 'categoryId', 100, $errors, 'Category');
        $icon = $payload['icon'] ?? null;
        if ($icon !== null && $icon !== '') {
            if (!is_string($icon)) {
                $errors['icon'] = 'Icon must be text.';
                $icon = null;
            } else {
                $icon = trim($icon);
                if (!ValidationRules::isSafeAssetReference($icon, 500)) {
                    $errors['icon'] = 'Icon must be a safe relative asset, Media Library path, or valid URL.';
                }
            }
        } else {
            $icon = null;
        }
        $displayOrder = $this->intValue($payload, 'displayOrder', 0, 100000, $errors, 'Display order');
        $featured = $this->boolValue($payload, 'featured', false, $errors, 'Featured');
        $isActive = $this->boolValue($payload, 'isActive', true, $errors, 'Active');
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return [
            'name' => $name,
            'slug' => $slug,
            'category_id' => $categoryId,
            'icon' => $icon,
            'display_order' => $displayOrder,
            'featured' => $featured,
            'is_active' => $isActive,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validateCategory(array $payload, bool $isCreate): array
    {
        $errors = [];
        $id = isset($payload['id']) && is_string($payload['id']) ? trim($payload['id']) : '';
        if ($isCreate) {
            if ($id === '') {
                $errors['id'] = 'Please enter a category ID.';
            } elseif (preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id) !== 1 || strlen($id) > 100) {
                $errors['id'] = 'Category ID may contain lowercase letters, numbers, and single hyphens only.';
            }
        }
        $title = $this->requiredText($payload, 'title', 160, $errors, 'Title');
        $description = $this->requiredText($payload, 'description', 500, $errors, 'Description');
        $displayOrder = $this->intValue($payload, 'displayOrder', 0, 100000, $errors, 'Display order');
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['id' => $id, 'title' => $title, 'description' => $description, 'display_order' => $displayOrder];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function requiredText(array $payload, string $key, int $max, array &$errors, string $label): string
    {
        $value = $payload[$key] ?? '';
        if ($value === null) {
            $value = '';
        }
        if (!is_string($value)) {
            $errors[$key] = $label . ' must be text.';
            return '';
        }
        $trimmed = trim($value);
        if ($trimmed === '') {
            $errors[$key] = 'Please enter ' . strtolower($label) . '.';
        } elseif (mb_strlen($trimmed, 'UTF-8') > $max) {
            $errors[$key] = $label . ' must be ' . $max . ' characters or fewer.';
        }
        return $trimmed;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function intValue(array $payload, string $key, int $default, int $max, array &$errors, string $label): int
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null || $payload[$key] === '') {
            return $default;
        }
        $value = $payload[$key];
        if (is_string($value) && preg_match('/^[0-9]+$/', $value) === 1) {
            $value = (int) $value;
        }
        if (!is_int($value) || $value < 0 || $value > $max) {
            $errors[$key] = $label . ' must be between 0 and ' . $max . '.';
            return $default;
        }
        return $value;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function boolValue(array $payload, string $key, bool $default, array &$errors, string $label): bool
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null) {
            return $default;
        }
        $value = $payload[$key];
        if (is_bool($value)) {
            return $value;
        }
        if ($value === 1 || $value === 0 || $value === '1' || $value === '0') {
            return (bool) $value;
        }
        $errors[$key] = $label . ' must be true or false.';
        return $default;
    }
}
