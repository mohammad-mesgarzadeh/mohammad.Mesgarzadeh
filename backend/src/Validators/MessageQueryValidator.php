<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class MessageQueryValidator
{
    private const ALLOWED_STATUSES = ['new', 'read', 'archived'];
    public const DEFAULT_PER_PAGE = 20;
    public const MAX_PER_PAGE = 50;

    /**
     * @param array<string, mixed> $query
     * @return array{page: int, perPage: int, status: ?string, search: ?string}
     */
    public function validate(array $query): array
    {
        $errors = [];

        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', self::DEFAULT_PER_PAGE, 1, self::MAX_PER_PAGE, 'Page size', $errors);

        $status = null;
        if (array_key_exists('status', $query)) {
            $raw = $query['status'];
            if (is_array($raw)) {
                $errors['status'] = 'Invalid status filter.';
            } elseif (is_string($raw) && trim($raw) !== '') {
                $candidate = strtolower(trim($raw));
                if (!in_array($candidate, self::ALLOWED_STATUSES, true)) {
                    $errors['status'] = 'Status must be one of: new, read, archived.';
                } else {
                    $status = $candidate;
                }
            }
        }

        $search = null;
        if (array_key_exists('q', $query)) {
            $raw = $query['q'];
            if (is_array($raw)) {
                $errors['q'] = 'Invalid search query.';
            } elseif (is_string($raw)) {
                $candidate = trim($raw);
                if ($candidate !== '') {
                    if (mb_strlen($candidate, 'UTF-8') > 100) {
                        $errors['q'] = 'Search query must be 100 characters or fewer.';
                    } else {
                        $search = $candidate;
                    }
                }
            } else {
                $errors['q'] = 'Invalid search query.';
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'page' => $page,
            'perPage' => $perPage,
            'status' => $status,
            'search' => $search,
        ];
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function intValue(
        array $query,
        string $key,
        int $default,
        int $min,
        ?int $max,
        string $label,
        array &$errors,
    ): int {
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
