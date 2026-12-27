<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class PortfolioQueryValidator
{
    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, status: ?string, categoryId: ?string, sort: string, page: int, perPage: int}
     */
    public function validateProjects(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 20, 1, 100, 'Page size', $errors);
        $search = $this->search($query, $errors);
        $status = $this->status($query, $errors);
        $categoryId = $this->slugFilter($query, 'categoryId', $errors);
        $sort = $this->sort($query, ['updated_desc', 'updated_asc', 'title_asc', 'title_desc', 'order_asc', 'order_desc'], 'updated_desc', $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['search' => $search, 'status' => $status, 'categoryId' => $categoryId, 'sort' => $sort, 'page' => $page, 'perPage' => $perPage];
    }

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, active: ?bool, sort: string, page: int, perPage: int}
     */
    public function validateServices(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 20, 1, 100, 'Page size', $errors);
        $search = $this->search($query, $errors);
        $active = $this->boolFilter($query, 'active', $errors);
        $sort = $this->sort($query, ['updated_desc', 'updated_asc', 'order_asc', 'order_desc', 'title_asc'], 'updated_desc', $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['search' => $search, 'active' => $active, 'sort' => $sort, 'page' => $page, 'perPage' => $perPage];
    }

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, active: ?bool, categoryId: ?string, sort: string, page: int, perPage: int}
     */
    public function validateSkills(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 50, 1, 100, 'Page size', $errors);
        $search = $this->search($query, $errors);
        $active = $this->boolFilter($query, 'active', $errors);
        $categoryId = $this->slugFilter($query, 'categoryId', $errors);
        $sort = $this->sort($query, ['updated_desc', 'updated_asc', 'order_asc', 'order_desc', 'name_asc', 'name_desc'], 'updated_desc', $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['search' => $search, 'active' => $active, 'categoryId' => $categoryId, 'sort' => $sort, 'page' => $page, 'perPage' => $perPage];
    }

    /**
     * @param array<string, mixed> $query
     * @return array{search: ?string, status: ?string, sort: string, page: int, perPage: int}
     */
    public function validateExperiences(array $query): array
    {
        $errors = [];
        $page = $this->intValue($query, 'page', 1, 1, null, 'Page', $errors);
        $perPage = $this->intValue($query, 'perPage', 20, 1, 100, 'Page size', $errors);
        $search = $this->search($query, $errors);
        $status = $this->status($query, $errors);
        $sort = $this->sort($query, ['updated_desc', 'updated_asc', 'start_asc', 'start_desc', 'order_asc', 'order_desc'], 'updated_desc', $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['search' => $search, 'status' => $status, 'sort' => $sort, 'page' => $page, 'perPage' => $perPage];
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function search(array $query, array &$errors): ?string
    {
        $raw = $query['search'] ?? $query['q'] ?? null;
        if ($raw === null || $raw === '') {
            return null;
        }
        if (!is_string($raw)) {
            $errors['search'] = 'Invalid search query.';
            return null;
        }
        $trimmed = trim($raw);
        if (mb_strlen($trimmed, 'UTF-8') > 100) {
            $errors['search'] = 'Search query must be 100 characters or fewer.';
            return null;
        }
        return $trimmed === '' ? null : $trimmed;
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function status(array $query, array &$errors): ?string
    {
        if (!isset($query['status']) || $query['status'] === '') {
            return null;
        }
        if (!is_string($query['status']) || !in_array($query['status'], ['draft', 'published', 'archived'], true)) {
            $errors['status'] = 'Status must be draft, published, or archived.';
            return null;
        }
        return $query['status'];
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function boolFilter(array $query, string $key, array &$errors): ?bool
    {
        if (!array_key_exists($key, $query) || $query[$key] === null || $query[$key] === '') {
            return null;
        }
        $raw = $query[$key];
        if ($raw === true || $raw === 'true' || $raw === '1' || $raw === 1) {
            return true;
        }
        if ($raw === false || $raw === 'false' || $raw === '0' || $raw === 0) {
            return false;
        }
        $errors[$key] = 'Filter must be true or false.';
        return null;
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function slugFilter(array $query, string $key, array &$errors): ?string
    {
        if (!isset($query[$key]) || $query[$key] === '') {
            return null;
        }
        if (!is_string($query[$key]) || mb_strlen(trim($query[$key]), 'UTF-8') > 100) {
            $errors[$key] = 'Invalid filter value.';
            return null;
        }
        return trim($query[$key]);
    }

    /**
     * @param array<string, mixed> $query
     * @param list<string> $allowed
     * @param array<string, string> $errors
     */
    private function sort(array $query, array $allowed, string $default, array &$errors): string
    {
        if (!isset($query['sort']) || $query['sort'] === '') {
            return $default;
        }
        if (!is_string($query['sort']) || !in_array(strtolower(trim($query['sort'])), $allowed, true)) {
            $errors['sort'] = 'Unsupported sort value.';
            return $default;
        }
        return strtolower(trim($query['sort']));
    }

    /**
     * @param array<string, mixed> $query
     * @param array<string, string> $errors
     */
    private function intValue(array $query, string $key, int $default, int $min, ?int $max, string $label, array &$errors): int
    {
        if (!isset($query[$key]) || $query[$key] === '') {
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
            $errors[$key] = $max !== null ? $label . ' must be between ' . $min . ' and ' . $max . '.' : $label . ' must be at least ' . $min . '.';
            return $default;
        }
        return $value;
    }
}
