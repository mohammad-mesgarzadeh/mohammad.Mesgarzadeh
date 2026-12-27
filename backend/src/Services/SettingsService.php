<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Exceptions\ValidationException;
use App\Repositories\MediaRepository;
use App\Repositories\SiteProfileRepository;
use App\Repositories\SiteSettingsRepository;
use App\Support\Locale;
use App\Support\SiteDefaults;
use App\Validators\SettingsValidator;

final class SettingsService
{
    public function __construct(
        private readonly SiteSettingsRepository $settings,
        private readonly SiteProfileRepository $profiles,
        private readonly MediaRepository $media,
        private readonly SettingsValidator $validator,
        private readonly ?TranslationService $translations = null,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function publicSettings(string $locale = Locale::DEFAULT): array
    {
        $identity = $this->identityRow();
        $seo = $this->seoRow();
        $identityPayload = [
                'websiteName' => (string) $identity['websiteName'],
                'websiteDescription' => (string) $identity['websiteDescription'],
                'logoUrl' => $this->resolveMediaUrl($identity['logoMediaId'] ?? null, null),
                'faviconUrl' => $this->resolveMediaUrl($identity['faviconMediaId'] ?? null, $identity['faviconUrl'] ?? null),
                'footerDescription' => $identity['footerDescription'] ?? null,
                'footerLinks' => $identity['footerLinks'] ?? [],
                'copyrightText' => $identity['copyrightText'] ?? null,
                'publicContactEmail' => $identity['publicContactEmail'] ?? null,
            ];
        $seoPayload = [
                'defaultTitle' => (string) $seo['defaultTitle'],
                'defaultDescription' => (string) $seo['defaultDescription'],
                'ogImageUrl' => $this->resolveMediaUrl($seo['ogImageMediaId'] ?? null, $seo['ogImageUrl'] ?? '/og-cover.png'),
                'ogSiteName' => $seo['ogSiteName'] ?? null,
                'twitterCard' => (string) ($seo['twitterCard'] ?? 'summary_large_image'),
                'canonicalOrigin' => (string) $seo['canonicalOrigin'],
                'indexable' => (bool) ($seo['indexable'] ?? true),
            ];
        if ($this->translations !== null && $locale !== Locale::DEFAULT) {
            $identityPayload = TranslationService::merge(
                $identityPayload,
                $this->translations->publishedFields('settings', 'identity', $locale),
            );
            $seoPayload = TranslationService::merge(
                $seoPayload,
                $this->translations->publishedFields('settings', 'seo', $locale),
            );
        }
        return [
            'identity' => $identityPayload,
            'seo' => $seoPayload,
            'socialLinks' => $this->socialLinks(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function adminSettings(): array
    {
        $identity = $this->identityRow();
        return [
            'identity' => [
                'websiteName' => (string) $identity['websiteName'],
                'websiteDescription' => (string) $identity['websiteDescription'],
                'logoMediaId' => $identity['logoMediaId'] ?? null,
                'logoUrl' => $this->resolveMediaUrl($identity['logoMediaId'] ?? null, null),
                'faviconMediaId' => $identity['faviconMediaId'] ?? null,
                'faviconUrl' => $this->resolveMediaUrl($identity['faviconMediaId'] ?? null, $identity['faviconUrl'] ?? null),
                'footerDescription' => $identity['footerDescription'] ?? null,
                'footerLinks' => $identity['footerLinks'] ?? [],
                'copyrightText' => $identity['copyrightText'] ?? null,
                'publicContactEmail' => $identity['publicContactEmail'] ?? null,
            ],
            'socialLinks' => $this->socialLinks(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function adminSeo(): array
    {
        $seo = $this->seoRow();
        return [
            'defaultTitle' => (string) $seo['defaultTitle'],
            'defaultDescription' => (string) $seo['defaultDescription'],
            'ogImageMediaId' => $seo['ogImageMediaId'] ?? null,
            'ogImageUrl' => $this->resolveMediaUrl($seo['ogImageMediaId'] ?? null, $seo['ogImageUrl'] ?? '/og-cover.png'),
            'ogSiteName' => $seo['ogSiteName'] ?? null,
            'twitterCard' => (string) ($seo['twitterCard'] ?? 'summary_large_image'),
            'canonicalOrigin' => (string) $seo['canonicalOrigin'],
            'indexable' => (bool) ($seo['indexable'] ?? true),
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function updateIdentity(array $payload): array
    {
        $data = $this->validator->validateIdentity($payload);
        if ($data['logo_media_id'] !== null && $this->media->findById((int) $data['logo_media_id']) === null) {
            throw new ValidationException(['logoMediaId' => 'Selected logo image does not exist.']);
        }
        if ($data['favicon_media_id'] !== null && $this->media->findById((int) $data['favicon_media_id']) === null) {
            throw new ValidationException(['faviconMediaId' => 'Selected favicon image does not exist.']);
        }
        $identity = [
            'websiteName' => $data['website_name'],
            'websiteDescription' => $data['website_description'],
            'logoMediaId' => $data['logo_media_id'],
            'logoUrl' => null,
            'faviconMediaId' => $data['favicon_media_id'],
            'faviconUrl' => $data['favicon_media_id'] === null ? '/favicon.svg' : null,
            'footerDescription' => $data['footer_description'],
            'footerLinks' => $data['footer_links'],
            'copyrightText' => $data['copyright_text'],
            'publicContactEmail' => $data['public_contact_email'],
        ];
        $this->profiles->transaction(function () use ($identity, $data): void {
            $this->settings->put('identity', $identity);
            if ($data['social_links'] !== null) {
                $this->settings->put('social_links', ['links' => $data['social_links']]);
            }
        });
        return $this->adminSettings();
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function updateSeo(array $payload): array
    {
        $data = $this->validator->validateSeo($payload);
        if ($data['og_image_media_id'] !== null && $this->media->findById((int) $data['og_image_media_id']) === null) {
            throw new ValidationException(['ogImageMediaId' => 'Selected Open Graph image does not exist.']);
        }
        $seo = [
            'defaultTitle' => $data['default_title'],
            'defaultDescription' => $data['default_description'],
            'ogImageMediaId' => $data['og_image_media_id'],
            'ogImageUrl' => $data['og_image_media_id'] === null ? '/og-cover.png' : null,
            'ogSiteName' => $data['og_site_name'],
            'twitterCard' => $data['twitter_card'],
            'canonicalOrigin' => $data['canonical_origin'],
            'indexable' => $data['indexable'],
        ];
        $this->settings->put('seo', $seo);
        return $this->adminSeo();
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
                $links[] = ['platform' => (string) $link['platform'], 'label' => (string) $link['label'], 'url' => (string) $link['url']];
            }
        }
        return $links;
    }

    /**
     * @return array<string, mixed>
     */
    private function identityRow(): array
    {
        return array_merge(SiteDefaults::identity(), $this->settings->get('identity') ?? []);
    }

    /**
     * @return array<string, mixed>
     */
    private function seoRow(): array
    {
        return array_merge(SiteDefaults::seo(), $this->settings->get('seo') ?? []);
    }

    private function resolveMediaUrl(mixed $mediaId, ?string $fallback): ?string
    {
        if ($mediaId !== null && $mediaId !== '') {
            $media = $this->media->findById((int) $mediaId);
            if ($media !== null) {
                return '/media/' . (string) $media['public_token'] . '/large';
            }
        }
        return $fallback === null || $fallback === '' ? null : $fallback;
    }
}
