<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class ProjectCategoryValidator
{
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
                $errors['id'] = 'Please enter a category ID.';
            } elseif (preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id) !== 1 || strlen($id) > 64) {
                $errors['id'] = 'Category ID may contain lowercase letters, numbers, and single hyphens only.';
            }
        }
        $label = $this->requiredText($payload, 'label', 120, $errors, 'Label');
        $shortLabel = $this->requiredText($payload, 'shortLabel', 80, $errors, 'Short label');
        $displayOrder = 0;
        if (isset($payload['displayOrder']) && $payload['displayOrder'] !== '' && $payload['displayOrder'] !== null) {
            $value = $payload['displayOrder'];
            if (is_string($value) && preg_match('/^[0-9]+$/', $value) === 1) {
                $value = (int) $value;
            }
            if (!is_int($value) || $value < 0 || $value > 100000) {
                $errors['displayOrder'] = 'Display order must be between 0 and 100000.';
            } else {
                $displayOrder = $value;
            }
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return ['id' => $id, 'label' => $label, 'short_label' => $shortLabel, 'display_order' => $displayOrder];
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
            $errors[$key] = 'Please enter a ' . strtolower($label) . '.';
        } elseif (mb_strlen($trimmed, 'UTF-8') > $max) {
            $errors[$key] = $label . ' must be ' . $max . ' characters or fewer.';
        }
        return $trimmed;
    }
}
