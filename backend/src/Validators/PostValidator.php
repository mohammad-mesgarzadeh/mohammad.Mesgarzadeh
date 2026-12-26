<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class PostValidator
{
    public const STATUSES = ['draft', 'published', 'archived'];

    public function __construct(private readonly EditorContentValidator $contentValidator)
    {
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validate(array $payload): array
    {
        $errors = [];

        $title = isset($payload['title']) && is_string($payload['title']) ? trim($payload['title']) : '';
        if ($title === '') {
            $errors['title'] = 'Please enter a title.';
        } elseif (mb_strlen($title, 'UTF-8') > 200) {
            $errors['title'] = 'Title must be 200 characters or fewer.';
        }

        $slug = isset($payload['slug']) && is_string($payload['slug']) ? trim($payload['slug']) : '';
        if ($slug === '') {
            $errors['slug'] = 'Please enter a slug.';
        } elseif (!ValidationRules::isValidSlug($slug)) {
            $errors['slug'] = 'Slug may contain letters, numbers, and single hyphens only.';
        }

        $excerpt = null;
        if (array_key_exists('excerpt', $payload) && $payload['excerpt'] !== null) {
            if (!is_string($payload['excerpt'])) {
                $errors['excerpt'] = 'Excerpt must be text.';
            } else {
                $trimmed = trim($payload['excerpt']);
                if (mb_strlen($trimmed, 'UTF-8') > 500) {
                    $errors['excerpt'] = 'Excerpt must be 500 characters or fewer.';
                }
                $excerpt = $trimmed === '' ? null : $trimmed;
            }
        }

        $content = null;
        if (!array_key_exists('content', $payload)) {
            $errors['content'] = 'Content must be a valid editor document.';
        } else {
            try {
                $content = $this->contentValidator->validate($payload['content']);
            } catch (ValidationException $exception) {
                foreach ($exception->fields() as $field => $message) {
                    $errors[$field] = $message;
                }
            }
        }

        $coverImageUrl = null;
        if (array_key_exists('coverImageUrl', $payload) && $payload['coverImageUrl'] !== null) {
            if (!is_string($payload['coverImageUrl'])) {
                $errors['coverImageUrl'] = 'Cover image URL must be text.';
            } else {
                $trimmed = trim($payload['coverImageUrl']);
                if ($trimmed !== '') {
                    if (!ValidationRules::isHttpUrl($trimmed) && !ValidationRules::isMediaPath($trimmed)) {
                        $errors['coverImageUrl'] = 'Cover image URL must be a valid http or https URL or Media Library path.';
                    }
                    $coverImageUrl = $trimmed;
                }
            }
        }

        $categoryId = null;
        if (array_key_exists('categoryId', $payload) && $payload['categoryId'] !== null && $payload['categoryId'] !== '') {
            $categoryId = $this->positiveInt($payload['categoryId']);
            if ($categoryId === null) {
                $errors['categoryId'] = 'Selected category is invalid.';
            }
        }

        $tagIds = [];
        if (array_key_exists('tagIds', $payload) && $payload['tagIds'] !== null) {
            if (!is_array($payload['tagIds']) || array_is_list($payload['tagIds']) === false) {
                $errors['tagIds'] = 'Selected tags are invalid.';
            } else {
                foreach ($payload['tagIds'] as $rawTagId) {
                    $tagId = $this->positiveInt($rawTagId);
                    if ($tagId === null) {
                        $errors['tagIds'] = 'Selected tags are invalid.';
                        break;
                    }
                    $tagIds[] = $tagId;
                }
                $tagIds = array_values(array_unique($tagIds));
                if (count($tagIds) > 50) {
                    $errors['tagIds'] = 'Too many tags selected.';
                }
            }
        }

        $isFeatured = false;
        if (array_key_exists('isFeatured', $payload) && $payload['isFeatured'] !== null) {
            if (is_bool($payload['isFeatured'])) {
                $isFeatured = $payload['isFeatured'];
            } elseif ($payload['isFeatured'] === 1 || $payload['isFeatured'] === 0 || $payload['isFeatured'] === '1' || $payload['isFeatured'] === '0') {
                $isFeatured = (bool) $payload['isFeatured'];
            } else {
                $errors['isFeatured'] = 'Featured must be true or false.';
            }
        }

        foreach (['metaTitle' => 200, 'metaDescription' => 320] as $field => $max) {
            $normalized = null;
            if (array_key_exists($field, $payload) && $payload[$field] !== null) {
                if (!is_string($payload[$field])) {
                    $errors[$field] = 'This field must be text.';
                } else {
                    $trimmed = trim($payload[$field]);
                    if (mb_strlen($trimmed, 'UTF-8') > $max) {
                        $errors[$field] = 'This field must be ' . $max . ' characters or fewer.';
                    }
                    $normalized = $trimmed === '' ? null : $trimmed;
                }
            }
            if ($field === 'metaTitle') {
                $metaTitle = $normalized;
            } else {
                $metaDescription = $normalized;
            }
        }

        $status = null;
        if (array_key_exists('status', $payload) && $payload['status'] !== null && $payload['status'] !== '') {
            if (!is_string($payload['status']) || !in_array($payload['status'], self::STATUSES, true)) {
                $errors['status'] = 'Status must be draft, published, or archived.';
            } else {
                $status = $payload['status'];
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'title' => $title,
            'slug' => $slug,
            'excerpt' => $excerpt,
            'content' => $content,
            'cover_image_url' => $coverImageUrl,
            'category_id' => $categoryId,
            'tag_ids' => $tagIds,
            'is_featured' => $isFeatured,
            'meta_title' => $metaTitle ?? null,
            'meta_description' => $metaDescription ?? null,
            'status' => $status,
        ];
    }

    private function positiveInt(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value > 0 ? $value : null;
        }
        if (is_string($value) && preg_match('/^[1-9][0-9]*$/', $value) === 1) {
            return (int) $value;
        }
        return null;
    }
}
