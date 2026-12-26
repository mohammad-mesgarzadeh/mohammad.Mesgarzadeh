<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class PostQueryValidator
{
    private const PUBLIC_SORTS = ['latest', 'oldest', 'updated'];
    private const ADMIN_SORTS = ['updated_desc', 'updated_asc', 'published_desc', 'published_asc', 'created_desc', 'created_asc'];

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, category: ?string, tag: ?string, featured: ?bool, sort: string, page: int, perPage: int}
     */
    public function validatePublic(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 9, 1, 50, 'Page size', $errors);
        $search = $this->search($query, $errors);
        $category = $this->slugFilter($query, 'category', $errors);
        $tag = $this->slugFilter($query, 'tag', $errors);

        $featured = null;
        if (array_key_exists('featured', $query) && $query['featured'] !== '' && $query['featured'] !== null) {
            $raw = $query['featured'];
            if ($raw === true || $raw === 'true' || $raw === '1' || $raw === 1) {
                $featured = true;
            } elseif ($raw === false || $raw === 'false' || $raw === '0' || $raw === 0) {
                $featured = false;
            } else {
                $errors['featured'] = 'Featured must be true or false.';
            }
        }

        $sort = 'latest';
        if (array_key_exists('sort', $query) && is_string($query['sort']) && trim($query['sort']) !== '') {
            $candidate = strtolower(trim($query['sort']));
            if (!in_array($candidate, self::PUBLIC_SORTS, true)) {
                $errors['sort'] = 'Sort must be one of: latest, oldest, updated.';
            } else {
                $sort = $candidate;
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'search' => $search,
            'category' => $category,
            'tag' => $tag,
            'featured' => $featured,
            'sort' => $sort,
            'page' => $page,
            'perPage' => $perPage,
        ];
    }

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, status: ?string, categoryId: ?int, tagId: ?int, sort: string, page: int, perPage: int}
     */
    public function validateAdmin(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 20, 1, 50, 'Page size', $errors);
        $search = $this->search($query, $errors);

        $status = null;
        if (array_key_exists('status', $query) && is_string($query['status']) && trim($query['status']) !== '') {
            $candidate = strtolower(trim($query['status']));
            if (!in_array($candidate, PostValidator::STATUSES, true)) {
                $errors['status'] = 'Status must be draft, published, or archived.';
            } else {
                $status = $candidate;
            }
        }

        $categoryId = $this->optionalId($query, 'categoryId', $errors);
        $tagId = $this->optionalId($query, 'tagId', $errors);

        $sort = 'updated_desc';
        if (array_key_exists('sort', $query) && is_string($query['sort']) && trim($query['sort']) !== '') {
            $candidate = strtolower(trim($query['sort']));
            if (!in_array($candidate, self::ADMIN_SORTS, true)) {
                $errors['sort'] = 'Unsupported sort value.';
            } else {
                $sort = $candidate;
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'search' => $search,
            'status' => $status,
            'categoryId' => $categoryId,
            'tagId' => $tagId,
            'sort' => $sort,
            'page' => $page,
            'perPage' => $perPage,
        ];
    }

    /**
     * @param array<string, mixed> $query
     */
    private function search(array $query, array &$errors): ?string
    {
        if (!array_key_exists('q', $query) || $query['q'] === null || $query['q'] === '') {
            return null;
        }
        if (!is_string($query['q'])) {
            $errors['q'] = 'Invalid search query.';
            return null;
        }
        $trimmed = trim($query['q']);
        if ($trimmed === '') {
            return null;
        }
        if (mb_strlen($trimmed, 'UTF-8') > 100) {
            $errors['q'] = 'Search query must be 100 characters or fewer.';
            return null;
        }
        return $trimmed;
    }

    /**
     * @param array<string, mixed> $query
     */
    private function slugFilter(array $query, string $key, array &$errors): ?string
    {
        if (!array_key_exists($key, $query) || $query[$key] === null || $query[$key] === '') {
            return null;
        }
        if (!is_string($query[$key])) {
            $errors[$key] = 'Invalid filter value.';
            return null;
        }
        $trimmed = trim($query[$key]);
        if ($trimmed === '') {
            return null;
        }
        if (!ValidationRules::isValidSlug($trimmed)) {
            $errors[$key] = 'Invalid filter value.';
            return null;
        }
        return $trimmed;
    }

    /**
     * @param array<string, mixed> $query
     */
    private function optionalId(array $query, string $key, array &$errors): ?int
    {
        if (!array_key_exists($key, $query) || $query[$key] === null || $query[$key] === '') {
            return null;
        }
        $raw = $query[$key];
        if (is_int($raw) && $raw > 0) {
            return $raw;
        }
        if (is_string($raw) && preg_match('/^[1-9][0-9]*$/', $raw) === 1) {
            return (int) $raw;
        }
        $errors[$key] = 'Filter ID must be a positive integer.';
        return null;
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function intValue(array $query, string $key, int $default, int $min, ?int $max, string $label, array &$errors): int
    {
        if (!array_key_exists($key, $query) || $query[$key] === null || $query[$key] === '') {
            return $default;
        }
        $raw = $query[$key];
        if (is_int($raw)) {
            $value = $raw;
        } elseif (is_string($raw) && preg_match('/^[0-9]+$/', $raw) === 1) {
            $value = (int) $raw;
        } else {
            $errors[$key] = $label . ' must be a positive integer.';
            return $default;
        }
        if ($value < $min || ($max !== null && $value > $max)) {
            $errors[$key] = $max !== null
                ? $label . ' must be between ' . $min . ' and ' . $max . '.'
                : $label . ' must be at least ' . $min . '.';
            return $default;
        }
        return $value;
    }
}
