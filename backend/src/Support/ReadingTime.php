<?php

declare(strict_types=1);

namespace App\Support;

final class ReadingTime
{
    private const WORDS_PER_MINUTE = 200;

    /**
     * @param array<string, mixed> $content
     */
    public static function minutes(array $content): int
    {
        $text = '';
        self::collectText($content, $text);
        $trimmed = trim($text);
        if ($trimmed === '') {
            return 1;
        }
        $words = preg_split('/\s+/u', $trimmed, -1, PREG_SPLIT_NO_EMPTY);
        $count = is_array($words) ? count($words) : 0;

        return max(1, (int) ceil($count / self::WORDS_PER_MINUTE));
    }

    /**
     * @param array<string, mixed> $node
     */
    private static function collectText(array $node, string &$text): void
    {
        if (($node['type'] ?? null) === 'text' && isset($node['text']) && is_string($node['text'])) {
            $text .= ' ' . $node['text'];
        }
        if (isset($node['content']) && is_array($node['content'])) {
            foreach ($node['content'] as $child) {
                if (is_array($child)) {
                    self::collectText($child, $text);
                }
            }
        }
    }
}
