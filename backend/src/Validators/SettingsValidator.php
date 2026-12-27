<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class SettingsValidator
{
    public function __construct(private readonly SocialLinksValidator $socialValidator)
    {
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validateIdentity(array $payload): array
    {
        $allowed = ['websiteName', 'websiteDescription', 'logoMediaId', 'faviconMediaId', 'footerDescription', 'footerLinks', 'copyrightText', 'publicContactEmail', 'socialLinks'];
        $errors = [];
        foreach (array_keys($payload) as $key) {
            if (!is_string($key) || !in_array($key, $allowed, true)) {
                throw new ValidationException(['_form' => 'Unknown website setting field.']);
            }
        }
        $name = $this->required($payload, 'websiteName', 160, $errors, 'Website name');
        $description = $this->required($payload, 'websiteDescription', 500, $errors, 'Website description');
        $footerDescription = $this->nullable($payload, 'footerDescription', 500, $errors, 'Footer description');
        $copyright = $this->nullable($payload, 'copyrightText', 200, $errors, 'Copyright text');

        $email = null;
        if (array_key_exists('publicContactEmail', $payload) && $payload['publicContactEmail'] !== null && $payload['publicContactEmail'] !== '') {
            if (!is_string($payload['publicContactEmail'])) {
                $errors['publicContactEmail'] = 'Public contact email must be text.';
            } else {
                $email = trim($payload['publicContactEmail']);
                if ($email !== '' && (strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false)) {
                    $errors['publicContactEmail'] = 'Please enter a valid public contact email address.';
                }
                if ($email === '') {
                    $email = null;
                }
            }
        }

        $logoId = $this->mediaId($payload, 'logoMediaId', $errors, 'Logo');
        $faviconId = $this->mediaId($payload, 'faviconMediaId', $errors, 'Favicon');

        $footerLinks = [];
        if (array_key_exists('footerLinks', $payload) && $payload['footerLinks'] !== null) {
            if (!is_array($payload['footerLinks']) || !array_is_list($payload['footerLinks'])) {
                $errors['footerLinks'] = 'Footer links must be a list.';
            } elseif (count($payload['footerLinks']) > 12) {
                $errors['footerLinks'] = 'You can add at most 12 footer links.';
            } else {
                foreach ($payload['footerLinks'] as $index => $link) {
                    if (!is_array($link) || !isset($link['label'], $link['url']) || !is_string($link['label']) || !is_string($link['url'])) {
                        $errors['footerLinks'] = 'Each footer link needs a label and URL.';
                        break;
                    }
                    $label = trim($link['label']);
                    $url = trim($link['url']);
                    if ($label === '' || mb_strlen($label, 'UTF-8') > 80) {
                        $errors['footerLinks'] = 'Footer link labels must be 1–80 characters.';
                        break;
                    }
                    $urlSafe = ValidationRules::isHttpUrl($url, 2048) || preg_match('#^/(?!/)[A-Za-z0-9/_-]*$#', $url) === 1 || str_starts_with($url, '#');
                    if (!$urlSafe) {
                        $errors['footerLinks'] = 'Footer links must use valid https URLs or safe internal paths.';
                        break;
                    }
                    $footerLinks[] = ['label' => $label, 'url' => $url];
                }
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
            'website_name' => $name,
            'website_description' => $description,
            'logo_media_id' => $logoId,
            'favicon_media_id' => $faviconId,
            'footer_description' => $footerDescription,
            'footer_links' => $footerLinks,
            'copyright_text' => $copyright,
            'public_contact_email' => $email,
            'social_links' => $socialLinks,
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function validateSeo(array $payload): array
    {
        $allowed = ['defaultTitle', 'defaultDescription', 'ogImageMediaId', 'ogSiteName', 'twitterCard', 'canonicalOrigin', 'indexable'];
        $errors = [];
        foreach (array_keys($payload) as $key) {
            if (!is_string($key) || !in_array($key, $allowed, true)) {
                throw new ValidationException(['_form' => 'Unknown SEO setting field.']);
            }
        }
        $title = $this->required($payload, 'defaultTitle', 200, $errors, 'Default page title');
        $description = $this->required($payload, 'defaultDescription', 320, $errors, 'Default meta description');
        $siteName = $this->nullable($payload, 'ogSiteName', 160, $errors, 'Open Graph site name');
        $ogImageId = $this->mediaId($payload, 'ogImageMediaId', $errors, 'Open Graph image');
        $twitterCard = isset($payload['twitterCard']) && is_string($payload['twitterCard']) ? trim($payload['twitterCard']) : 'summary_large_image';
        if (!in_array($twitterCard, ['summary', 'summary_large_image'], true)) {
            $errors['twitterCard'] = 'Twitter card must be summary or summary_large_image.';
        }
        $canonical = isset($payload['canonicalOrigin']) && is_string($payload['canonicalOrigin']) ? rtrim(trim($payload['canonicalOrigin']), '/') : '';
        if ($canonical === '' || filter_var($canonical, FILTER_VALIDATE_URL) === false) {
            $errors['canonicalOrigin'] = 'Canonical origin must be a valid http or https URL.';
        } else {
            $parts = parse_url($canonical);
            $scheme = strtolower((string) ($parts['scheme'] ?? ''));
            if (!in_array($scheme, ['http', 'https'], true) || empty($parts['host']) || isset($parts['query']) || isset($parts['fragment'])) {
                $errors['canonicalOrigin'] = 'Canonical origin must be an http(s) origin with optional base path.';
            }
        }
        $indexable = true;
        if (array_key_exists('indexable', $payload)) {
            $value = $payload['indexable'];
            if (is_bool($value)) {
                $indexable = $value;
            } elseif ($value === 1 || $value === 0 || $value === '1' || $value === '0') {
                $indexable = (bool) $value;
            } else {
                $errors['indexable'] = 'Indexable must be true or false.';
            }
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        return [
            'default_title' => $title,
            'default_description' => $description,
            'og_image_media_id' => $ogImageId,
            'og_site_name' => $siteName,
            'twitter_card' => $twitterCard,
            'canonical_origin' => $canonical,
            'indexable' => $indexable,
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

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function mediaId(array $payload, string $key, array &$errors, string $label): ?int
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null || $payload[$key] === '') {
            return null;
        }
        $value = $payload[$key];
        if (is_string($value) && ctype_digit($value)) {
            $value = (int) $value;
        }
        if (!is_int($value) || $value < 1) {
            $errors[$key] = $label . ' media ID is invalid.';
            return null;
        }
        return $value;
    }
}
