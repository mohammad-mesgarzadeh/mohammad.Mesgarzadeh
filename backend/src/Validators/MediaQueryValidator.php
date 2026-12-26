<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class MediaQueryValidator
{
    public const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
    private const SORTS = ['created_desc', 'created_asc', 'filename_asc', 'filename_desc', 'size_desc', 'size_asc'];

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, mimeType: ?string, sort: string, page: int, perPage: int}
     */
    public function validate(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 24, 1, 100, 'Page size', $errors);

        $search = null;
        $rawSearch = $query['search'] ?? $query['q'] ?? null;
        if ($rawSearch !== null && $rawSearch !== '') {
            if (!is_string($rawSearch)) {
                $errors['search'] = 'Invalid search query.';
            } else {
                $trimmed = trim($rawSearch);
                if (mb_strlen($trimmed, 'UTF-8') > 100) {
                    $errors['search'] = 'Search query must be 100 characters or fewer.';
                } elseif ($trimmed !== '') {
                    $search = $trimmed;
                }
            }
        }

        $mimeType = null;
        if (array_key_exists('mimeType', $query) && $query['mimeType'] !== null && $query['mimeType'] !== '') {
            if (!is_string($query['mimeType']) || !in_array(strtolower(trim($query['mimeType'])), self::MIME_TYPES, true)) {
                $errors['mimeType'] = 'Unsupported image type filter.';
            } else {
                $mimeType = strtolower(trim($query['mimeType']));
            }
        }

        $sort = 'created_desc';
        if (array_key_exists('sort', $query) && is_string($query['sort']) && trim($query['sort']) !== '') {
            $candidate = strtolower(trim($query['sort']));
            if (!in_array($candidate, self::SORTS, true)) {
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
            'mimeType' => $mimeType,
            'sort' => $sort,
            'page' => $page,
            'perPage' => $perPage,
        ];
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
