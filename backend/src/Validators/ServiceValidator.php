<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class ServiceValidator
{
    public const ICONS = ['globe', 'layout-dashboard', 'shopping-bag', 'code', 'smartphone', 'palette', 'settings', 'rocket', 'layers', 'database'];

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validate(array $payload, bool $isCreate): array
    {
        $errors = [];
        $id = isset($payload['id']) && is_string($payload['id']) ? trim($payload['id']) : '';
        if ($isCreate) {
            if ($id === '') {
                $errors['id'] = 'Please enter a stable service ID.';
            } elseif (preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id) !== 1 || strlen($id) > 100) {
                $errors['id'] = 'Service ID may contain lowercase letters, numbers, and single hyphens only.';
            }
        }
        $number = $this->text($payload, 'number', 10, $errors, 'Number') ?: '01';
        $title = $this->text($payload, 'title', 200, $errors, 'Title', true);
        $summary = $this->text($payload, 'summary', 500, $errors, 'Summary', true);
        $detailed = $this->nullableText($payload, 'detailedDescription', 5000, $errors, 'Detailed description');
        $icon = isset($payload['icon']) && is_string($payload['icon']) && trim($payload['icon']) !== '' ? trim($payload['icon']) : null;
        if ($icon !== null && !in_array($icon, self::ICONS, true)) {
            $errors['icon'] = 'Choose a supported icon identifier.';
        }
        $deliverables = $this->stringList($payload, 'deliverables', 30, 300, $errors, 'Deliverables');
        $related = $this->stringList($payload, 'relatedProjectSlugs', 50, 200, $errors, 'Related projects');
        foreach ($related as $slug) {
            if (preg_match('/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u', $slug) !== 1) {
                $errors['relatedProjectSlugs'] = 'Related project slugs are invalid.';
                break;
            }
        }
        $displayOrder = $this->intValue($payload, 'displayOrder', 0, 100000, $errors, 'Display order');
        $isActive = $this->boolValue($payload, 'isActive', true, $errors);
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return [
            'id' => $id,
            'number' => $number,
            'title' => $title,
            'summary' => $summary,
            'detailed_description' => $detailed,
            'icon' => $icon,
            'deliverables' => $deliverables,
            'related_project_slugs' => $related,
            'display_order' => $displayOrder,
            'is_active' => $isActive,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function text(array $payload, string $key, int $max, array &$errors, string $label, bool $required = false): string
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
        $errors[$key] = 'Active status must be true or false.';
        return $default;
    }
}
