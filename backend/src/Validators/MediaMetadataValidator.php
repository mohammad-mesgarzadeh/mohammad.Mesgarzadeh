<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class MediaMetadataValidator
{
    /**
     * @param array<string, mixed> $payload
     * @return array{alt_text?: ?string, caption?: ?string}
     */
    public function validate(array $payload): array
    {
        $allowed = ['altText', 'alt_text', 'caption'];
        foreach (array_keys($payload) as $key) {
            if (!is_string($key) || !in_array($key, $allowed, true)) {
                throw new ValidationException(['_form' => 'Unknown media metadata field.']);
            }
        }

        $errors = [];
        $updates = [];

        $altKey = array_key_exists('altText', $payload) ? 'altText' : (array_key_exists('alt_text', $payload) ? 'alt_text' : null);
        if ($altKey !== null) {
            $value = $payload[$altKey];
            if ($value === null) {
                $updates['alt_text'] = null;
            } elseif (!is_string($value)) {
                $errors['alt_text'] = 'Alt text must be text.';
            } else {
                $trimmed = trim($value);
                if (mb_strlen($trimmed, 'UTF-8') > 300) {
                    $errors['alt_text'] = 'Alt text must be 300 characters or fewer.';
                } else {
                    $updates['alt_text'] = $trimmed === '' ? null : $trimmed;
                }
            }
        }

        if (array_key_exists('caption', $payload)) {
            $value = $payload['caption'];
            if ($value === null) {
                $updates['caption'] = null;
            } elseif (!is_string($value)) {
                $errors['caption'] = 'Caption must be text.';
            } else {
                $trimmed = trim($value);
                if (mb_strlen($trimmed, 'UTF-8') > 500) {
                    $errors['caption'] = 'Caption must be 500 characters or fewer.';
                } else {
                    $updates['caption'] = $trimmed === '' ? null : $trimmed;
                }
            }
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        if ($updates === []) {
            throw new ValidationException(['_form' => 'Provide alt text or a caption to update.']);
        }
        return $updates;
    }
}
