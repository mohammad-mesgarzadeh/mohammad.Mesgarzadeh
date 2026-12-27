<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class ProjectValidator
{
    public const ACCENTS = ['terracotta', 'navy', 'forest', 'gold', 'coral'];
    public const STATUSES = ['draft', 'published', 'archived'];

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validate(array $payload): array
    {
        $errors = [];
        $title = $this->text($payload, 'title', 200, $errors, true, 'Title');
        $slug = $this->text($payload, 'slug', 200, $errors, true, 'Slug');
        if ($slug !== '' && !ValidationRules::isValidSlug($slug)) {
            $errors['slug'] = 'Slug may contain letters, numbers, and single hyphens only.';
        }
        $short = $this->text($payload, 'shortDescription', 500, $errors, true, 'Short description');
        $description = $this->nullableText($payload, 'description', 10000, $errors, 'Description');
        $categoryId = $this->text($payload, 'categoryId', 64, $errors, true, 'Category');
        $features = $this->stringList($payload, 'features', 30, 300, $errors, 'Features');
        $technologies = $this->stringList($payload, 'technologies', 40, 100, $errors, 'Technologies');
        $githubUrl = $this->url($payload, 'githubUrl', $errors, 'GitHub URL');
        $liveUrl = $this->url($payload, 'liveUrl', $errors, 'Live demo URL');
        $cover = $this->asset($payload, 'coverImageUrl', $errors, 'Cover image');
        $imageAlt = $this->nullableText($payload, 'imageAlt', 300, $errors, 'Image alt text');
        $imageWidth = $this->optionalInt($payload, 'imageWidth', 0, 20000, $errors, 'Image width');
        $imageHeight = $this->optionalInt($payload, 'imageHeight', 0, 20000, $errors, 'Image height');
        $accent = $this->text($payload, 'accent', 32, $errors, false, 'Accent') ?: 'terracotta';
        if (!in_array($accent, self::ACCENTS, true)) {
            $errors['accent'] = 'Unsupported project accent.';
        }
        $featured = $this->bool($payload, 'featured', $errors, 'Featured');
        $displayOrder = $this->optionalInt($payload, 'displayOrder', 0, 100000, $errors, 'Display order') ?? 0;
        $metaTitle = $this->nullableText($payload, 'metaTitle', 200, $errors, 'Meta title');
        $metaDescription = $this->nullableText($payload, 'metaDescription', 320, $errors, 'Meta description');
        $status = isset($payload['status']) && is_string($payload['status']) ? $payload['status'] : 'draft';
        if (!in_array($status, self::STATUSES, true)) {
            $errors['status'] = 'Status must be draft, published, or archived.';
        }
        if ($githubUrl === '' && $liveUrl === '') {
            $errors['liveUrl'] = 'Add at least a GitHub or live demo URL.';
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return [
            'title' => $title,
            'slug' => $slug,
            'short_description' => $short,
            'description' => $description,
            'category_id' => $categoryId,
            'features' => $features,
            'technologies' => $technologies,
            'github_url' => $githubUrl === '' ? null : $githubUrl,
            'live_url' => $liveUrl === '' ? null : $liveUrl,
            'cover_image_url' => $cover === '' ? null : $cover,
            'image_alt' => $imageAlt,
            'image_width' => $imageWidth,
            'image_height' => $imageHeight,
            'accent' => $accent,
            'featured' => $featured,
            'display_order' => $displayOrder,
            'meta_title' => $metaTitle,
            'meta_description' => $metaDescription,
            'status' => $status,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function text(array $payload, string $key, int $max, array &$errors, bool $required, string $label): string
    {
        $value = $payload[$key] ?? null;
        if ($value === null) {
            $value = '';
        }
        if (!is_string($value)) {
            $errors[$key] = $label . ' must be text.';
            return '';
        }
        $trimmed = trim($value);
        if ($required && $trimmed === '') {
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
    private function nullableText(array $payload, string $key, int $max, array &$errors, string $label): ?string
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null) {
            return null;
        }
        if (!is_string($payload[$key])) {
            $errors[$key] = $label . ' must be text.';
            return null;
        }
        $trimmed = trim($payload[$key]);
        if (mb_strlen($trimmed, 'UTF-8') > $max) {
            $errors[$key] = $label . ' must be ' . $max . ' characters or fewer.';
        }
        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     * @return list<string>
     */
    private function stringList(array $payload, string $key, int $maxItems, int $maxLength, array &$errors, string $label): array
    {
        $value = $payload[$key] ?? [];
        if (!is_array($value) || !array_is_list($value)) {
            $errors[$key] = $label . ' must be a list.';
            return [];
        }
        $result = [];
        foreach ($value as $item) {
            if (!is_string($item)) {
                $errors[$key] = $label . ' must contain text values.';
                return [];
            }
            $trimmed = trim($item);
            if ($trimmed === '') {
                continue;
            }
            if (mb_strlen($trimmed, 'UTF-8') > $maxLength) {
                $errors[$key] = $label . ' entries must be ' . $maxLength . ' characters or fewer.';
                return [];
            }
            $result[] = $trimmed;
        }
        if (count($result) > $maxItems) {
            $errors[$key] = 'Too many ' . strtolower($label) . '.';
        }
        return array_values(array_unique($result));
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function url(array $payload, string $key, array &$errors, string $label): string
    {
        $value = $payload[$key] ?? '';
        if ($value === null) {
            return '';
        }
        if (!is_string($value)) {
            $errors[$key] = $label . ' must be text.';
            return '';
        }
        $trimmed = trim($value);
        if ($trimmed !== '' && !ValidationRules::isHttpUrl($trimmed)) {
            $errors[$key] = $label . ' must be a valid http or https URL.';
        }
        return $trimmed;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function asset(array $payload, string $key, array &$errors, string $label): string
    {
        $value = $payload[$key] ?? '';
        if ($value === null) {
            return '';
        }
        if (!is_string($value)) {
            $errors[$key] = $label . ' must be text.';
            return '';
        }
        $trimmed = trim($value);
        if ($trimmed !== '' && !ValidationRules::isSafeAssetReference($trimmed)) {
            $errors[$key] = $label . ' must be a valid http(s) URL, Media Library path, or safe relative asset.';
        }
        return $trimmed;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function bool(array $payload, string $key, array &$errors, string $label): bool
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null) {
            return false;
        }
        $value = $payload[$key];
        if (is_bool($value)) {
            return $value;
        }
        if ($value === 1 || $value === 0 || $value === '1' || $value === '0') {
            return (bool) $value;
        }
        $errors[$key] = $label . ' must be true or false.';
        return false;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function optionalInt(array $payload, string $key, int $min, int $max, array &$errors, string $label): ?int
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null || $payload[$key] === '') {
            return null;
        }
        $value = $payload[$key];
        if (is_string($value) && preg_match('/^[0-9]+$/', $value) === 1) {
            $value = (int) $value;
        }
        if (!is_int($value) || $value < $min || $value > $max) {
            $errors[$key] = $label . ' must be between ' . $min . ' and ' . $max . '.';
            return null;
        }
        return $value;
    }
}
