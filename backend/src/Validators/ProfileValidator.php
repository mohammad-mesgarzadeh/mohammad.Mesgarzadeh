<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class ProfileValidator
{
    public function __construct(private readonly SocialLinksValidator $socialValidator)
    {
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validate(array $payload): array
    {
        $allowed = ['fullName', 'professionalTitle', 'shortBio', 'biography', 'location', 'publicEmail', 'resumeUrl', 'avatarMediaId', 'removeAvatar', 'socialLinks'];
        $errors = [];
        foreach (array_keys($payload) as $key) {
            if (!is_string($key) || !in_array($key, $allowed, true)) {
                throw new ValidationException(['_form' => 'Unknown profile field.']);
            }
        }
        $fullName = $this->required($payload, 'fullName', 160, $errors, 'Full name');
        $title = $this->required($payload, 'professionalTitle', 160, $errors, 'Professional title');
        $shortBio = $this->required($payload, 'shortBio', 500, $errors, 'Short biography');
        $biography = $this->nullable($payload, 'biography', 5000, $errors, 'Detailed biography');
        $location = $this->nullable($payload, 'location', 160, $errors, 'Location');

        $email = null;
        if (array_key_exists('publicEmail', $payload) && $payload['publicEmail'] !== null && $payload['publicEmail'] !== '') {
            if (!is_string($payload['publicEmail'])) {
                $errors['publicEmail'] = 'Public email must be text.';
            } else {
                $email = trim($payload['publicEmail']);
                if ($email !== '' && (strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false)) {
                    $errors['publicEmail'] = 'Please enter a valid public email address.';
                }
                if ($email === '') {
                    $email = null;
                }
            }
        }

        $resume = null;
        if (array_key_exists('resumeUrl', $payload) && $payload['resumeUrl'] !== null && $payload['resumeUrl'] !== '') {
            if (!is_string($payload['resumeUrl'])) {
                $errors['resumeUrl'] = 'Resume URL must be text.';
            } else {
                $resume = trim($payload['resumeUrl']);
                if ($resume !== '' && !ValidationRules::isHttpUrl($resume, 2048)) {
                    $errors['resumeUrl'] = 'Resume URL must be a valid http or https URL.';
                }
                if ($resume === '') {
                    $resume = null;
                }
            }
        }

        $avatarMediaId = null;
        $avatarProvided = array_key_exists('avatarMediaId', $payload);
        if ($avatarProvided && $payload['avatarMediaId'] !== null && $payload['avatarMediaId'] !== '') {
            $raw = $payload['avatarMediaId'];
            if (is_string($raw) && ctype_digit($raw)) {
                $raw = (int) $raw;
            }
            if (!is_int($raw) || $raw < 1) {
                $errors['avatarMediaId'] = 'Selected profile image is invalid.';
            } else {
                $avatarMediaId = $raw;
            }
        }
        $removeAvatar = false;
        if (array_key_exists('removeAvatar', $payload)) {
            if (is_bool($payload['removeAvatar'])) {
                $removeAvatar = $payload['removeAvatar'];
            } elseif ($payload['removeAvatar'] === 1 || $payload['removeAvatar'] === '1') {
                $removeAvatar = true;
            }
        }

        $socialLinks = null;
        if (array_key_exists('socialLinks', $payload)) {
            $socialLinks = $this->socialValidator->validate($payload['socialLinks'], $errors);
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'full_name' => $fullName,
            'professional_title' => $title,
            'short_bio' => $shortBio,
            'biography' => $biography,
            'location' => $location,
            'public_email' => $email,
            'resume_url' => $resume,
            'avatar_media_id' => $avatarProvided ? $avatarMediaId : null,
            'avatar_media_provided' => $avatarProvided,
            'remove_avatar' => $removeAvatar,
            'social_links' => $socialLinks,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function required(array $payload, string $key, int $max, array &$errors, string $label): string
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
    private function nullable(array $payload, string $key, int $max, array &$errors, string $label): ?string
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
}
