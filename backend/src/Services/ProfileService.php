<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Exceptions\ValidationException;
use App\Repositories\MediaRepository;
use App\Repositories\SiteProfileRepository;
use App\Repositories\SiteSettingsRepository;
use App\Support\Locale;
use App\Support\SiteDefaults;
use App\Validators\ProfileValidator;

final class ProfileService
{
    public function __construct(
        private readonly SiteProfileRepository $profiles,
        private readonly SiteSettingsRepository $settings,
        private readonly MediaRepository $media,
        private readonly ProfileValidator $validator,
        private readonly ?TranslationService $translations = null,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function publicProfile(string $locale = Locale::DEFAULT): array
    {
        $row = $this->currentRow();
        $payload = [
            'fullName' => (string) $row['full_name'],
            'professionalTitle' => (string) $row['professional_title'],
            'shortBio' => (string) $row['short_bio'],
            'biography' => $row['biography'] === null ? null : (string) $row['biography'],
            'location' => $row['location'] === null ? null : (string) $row['location'],
            'avatarUrl' => $this->resolveAvatar($row['avatar_media_id'], $row['avatar_url']),
            'publicEmail' => $row['public_email'] === null ? null : (string) $row['public_email'],
            'resumeUrl' => $row['resume_url'] === null ? null : (string) $row['resume_url'],
            'socialLinks' => $this->socialLinks(),
        ];
        if ($this->translations !== null && $locale !== Locale::DEFAULT) {
            $fields = $this->translations->publishedFields('profile', '1', $locale);
            $payload = TranslationService::merge($payload, $fields);
            $payload['language'] = $fields !== null ? 'fa' : 'en';
            $payload['translationAvailable'] = $fields !== null;
        }
        return $payload;
    }

    /**
     * @return array<string, mixed>
     */
    public function adminProfile(): array
    {
        $row = $this->currentRow();
        $public = $this->publicProfile();
        $public['avatarMediaId'] = $row['avatar_media_id'] === null ? null : (int) $row['avatar_media_id'];
        $public['updatedAt'] = isset($row['updated_at']) ? (string) $row['updated_at'] : null;
        return $public;
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function updateProfile(array $payload): array
    {
        $data = $this->validator->validate($payload);
        $existing = $this->currentRow();
        $avatarMediaId = $existing['avatar_media_id'] === null ? null : (int) $existing['avatar_media_id'];
        $avatarUrl = $existing['avatar_url'] === null ? null : (string) $existing['avatar_url'];

        if ($data['remove_avatar']) {
            $avatarMediaId = null;
            $avatarUrl = null;
        } elseif ($data['avatar_media_provided'] && $data['avatar_media_id'] !== null) {
            if ($this->media->findById((int) $data['avatar_media_id']) === null) {
                throw new ValidationException(['avatarMediaId' => 'Selected profile image does not exist.']);
            }
            $avatarMediaId = (int) $data['avatar_media_id'];
            $avatarUrl = null;
        }

        $row = [
            'full_name' => $data['full_name'],
            'professional_title' => $data['professional_title'],
            'short_bio' => $data['short_bio'],
            'biography' => $data['biography'],
            'location' => $data['location'],
            'avatar_media_id' => $avatarMediaId,
            'avatar_url' => $avatarUrl,
            'public_email' => $data['public_email'],
            'resume_url' => $data['resume_url'],
        ];

        $this->profiles->transaction(function () use ($row, $data): void {
            $this->profiles->save($row);
            if ($data['social_links'] !== null) {
                $this->settings->put('social_links', ['links' => $data['social_links']]);
            }
        });

        return $this->adminProfile();
    }

    /**
     * @return list<array{platform: string, label: string, url: string}>
     */
    public function socialLinks(): array
    {
        $stored = $this->settings->get('social_links');
        if ($stored === null || !isset($stored['links']) || !is_array($stored['links'])) {
            return SiteDefaults::socialLinks();
        }
        $links = [];
        foreach ($stored['links'] as $link) {
            if (is_array($link) && isset($link['platform'], $link['label'], $link['url'])) {
                $links[] = [
                    'platform' => (string) $link['platform'],
                    'label' => (string) $link['label'],
                    'url' => (string) $link['url'],
                ];
            }
        }
        return $links;
    }

    /**
     * @return array<string, mixed>
     */
    private function currentRow(): array
    {
        $row = $this->profiles->get();
        if ($row !== null) {
            return $row;
        }
        $defaults = SiteDefaults::profile();
        return [
            'full_name' => $defaults['fullName'],
            'professional_title' => $defaults['professionalTitle'],
            'short_bio' => $defaults['shortBio'],
            'biography' => $defaults['biography'],
            'location' => $defaults['location'],
            'avatar_media_id' => null,
            'avatar_url' => $defaults['avatarUrl'],
            'public_email' => $defaults['publicEmail'],
            'resume_url' => $defaults['resumeUrl'],
            'updated_at' => null,
        ];
    }

    private function resolveAvatar(mixed $mediaId, mixed $fallback): ?string
    {
        if ($mediaId !== null && $mediaId !== '') {
            $media = $this->media->findById((int) $mediaId);
            if ($media !== null) {
                return '/media/' . (string) $media['public_token'] . '/large';
            }
        }
        return $fallback === null || $fallback === '' ? null : (string) $fallback;
    }
}
