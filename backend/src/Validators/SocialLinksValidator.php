<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class SocialLinksValidator
{
    public const PLATFORMS = ['github', 'linkedin', 'twitter', 'x', 'instagram', 'youtube', 'dribbble', 'behance', 'email', 'website', 'facebook', 'telegram'];

    /**
     * @return list<array{platform: string, label: string, url: string}>
     */
    public function validate(mixed $value, array &$errors, string $field = 'socialLinks'): array
    {
        if (!is_array($value) || !array_is_list($value)) {
            $errors[$field] = 'Social links must be a list.';
            return [];
        }
        if (count($value) > 12) {
            $errors[$field] = 'You can add at most 12 social links.';
            return [];
        }
        $result = [];
        $platforms = [];
        foreach ($value as $index => $item) {
            if (!is_array($item)) {
                $errors[$field] = 'Each social link must be an object.';
                return [];
            }
            $platform = isset($item['platform']) && is_string($item['platform']) ? trim($item['platform']) : '';
            $label = isset($item['label']) && is_string($item['label']) ? trim($item['label']) : '';
            $url = isset($item['url']) && is_string($item['url']) ? trim($item['url']) : '';
            if (!in_array($platform, self::PLATFORMS, true)) {
                $errors[$field] = 'Social link #' . ($index + 1) . ' uses an unsupported platform.';
                return [];
            }
            if (isset($platforms[$platform])) {
                $errors[$field] = 'Duplicate social platform: ' . $platform . '.';
                return [];
            }
            $platforms[$platform] = true;
            if ($label === '' || mb_strlen($label, 'UTF-8') > 80) {
                $errors[$field] = 'Social link labels must be 1–80 characters.';
                return [];
            }
            $safe = ValidationRules::isHttpUrl($url, 2048);
            if ($platform === 'email' && !$safe) {
                $safe = preg_match('/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i', $url) === 1;
            }
            if (!$safe) {
                $errors[$field] = 'Social links must use valid http(s) URLs' . ($platform === 'email' ? ' or a mailto address.' : '.');
                return [];
            }
            $result[] = ['platform' => $platform, 'label' => $label, 'url' => $url];
        }
        return $result;
    }
}
