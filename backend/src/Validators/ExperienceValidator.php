<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class ExperienceValidator
{
    public const STATUSES = ['draft', 'published', 'archived'];

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validate(array $payload): array
    {
        $errors = [];
        $title = $this->requiredText($payload, 'positionTitle', 200, $errors, 'Position title');
        $organization = $this->requiredText($payload, 'organization', 200, $errors, 'Organization');
        $employmentType = $this->nullableText($payload, 'employmentType', 100, $errors, 'Employment type');
        $location = $this->nullableText($payload, 'location', 200, $errors, 'Location');
        $description = $this->nullableText($payload, 'description', 5000, $errors, 'Description');
        $start = $this->date($payload['startDate'] ?? null, 'startDate', 'Start date', $errors, true);
        $isCurrent = $this->boolValue($payload, 'isCurrent', false, $errors);
        $endRaw = $payload['endDate'] ?? null;
        $end = $this->date($endRaw, 'endDate', 'End date', $errors, false);
        if ($isCurrent && $end !== null) {
            $errors['endDate'] = 'Current positions should not have an end date.';
        }
        if (!$isCurrent && $start !== null && $end !== null && $end < $start) {
            $errors['endDate'] = 'End date cannot be before the start date.';
        }
        $technologies = $this->stringList($payload, 'technologies', 30, 100, $errors, 'Technologies');
        $displayOrder = $this->intValue($payload, 'displayOrder', 0, 100000, $errors, 'Display order');
        $status = isset($payload['status']) && is_string($payload['status']) ? $payload['status'] : 'draft';
        if (!in_array($status, self::STATUSES, true)) {
            $errors['status'] = 'Status must be draft, published, or archived.';
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return [
            'position_title' => $title,
            'organization' => $organization,
            'employment_type' => $employmentType,
            'location' => $location,
            'description' => $description,
            'start_date' => $start,
            'end_date' => $isCurrent ? null : $end,
            'is_current' => $isCurrent,
            'technologies' => $technologies,
            'display_order' => $displayOrder,
            'status' => $status,
        ];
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
     * @param array<string, string> $errors
     */
    private function date(mixed $value, string $key, string $label, array &$errors, bool $required): ?string
    {
        if ($value === null || $value === '') {
            if ($required) {
                $errors[$key] = 'Please enter a ' . strtolower($label) . ' (YYYY-MM-DD).';
            }
            return null;
        }
        if (!is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1) {
            $errors[$key] = $label . ' must use YYYY-MM-DD format.';
            return null;
        }
        [$year, $month, $day] = array_map('intval', explode('-', $value));
        if (!checkdate($month, $day, $year)) {
            $errors[$key] = $label . ' is not a valid date.';
            return null;
        }
        return $value;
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
    private function boolValue(array $payload, string $key, bool $default, array &$errors): bool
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
        $errors[$key] = 'Value must be true or false.';
        return $default;
    }
}
