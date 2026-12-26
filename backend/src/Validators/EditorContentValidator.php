<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;
use App\Support\ValidationRules;

final class EditorContentValidator
{
    private const ALLOWED_NODES = [
        'doc', 'paragraph', 'text', 'heading', 'bulletList', 'orderedList', 'listItem',
        'blockquote', 'codeBlock', 'hardBreak', 'horizontalRule', 'image',
        'table', 'tableRow', 'tableCell', 'tableHeader',
    ];
    private const ALLOWED_MARKS = ['bold', 'italic', 'strike', 'code', 'underline', 'link'];
    private const MAX_BYTES = 150000;
    private const MAX_NODES = 2500;
    private const MAX_DEPTH = 12;
    private const MAX_TEXT_LENGTH = 100000;
    private const MAX_NODE_TEXT_LENGTH = 20000;

    /**
     * @return array<string, mixed>
     */
    public function validate(mixed $content): array
    {
        if (!is_array($content) || array_is_list($content)) {
            $this->fail('Content must be a valid editor document.');
        }
        if (($content['type'] ?? null) !== 'doc') {
            $this->fail('Content must be a valid editor document.');
        }

        $nodeCount = 0;
        $textLength = 0;
        $depth = 0;
        $sanitized = $this->sanitizeNode($content, $depth, $nodeCount, $textLength);

        $children = $sanitized['content'] ?? [];
        if (!is_array($children) || $children === []) {
            $this->fail('Article content cannot be empty.');
        }
        if ($textLength > self::MAX_TEXT_LENGTH) {
            $this->fail('Article content is too long.');
        }

        $encoded = json_encode($sanitized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($encoded === false || strlen($encoded) > self::MAX_BYTES) {
            $this->fail('Article content is too large.');
        }

        return $sanitized;
    }

    /**
     * @param array<string, mixed> $node
     * @return array<string, mixed>
     */
    private function sanitizeNode(array $node, int $depth, int &$nodeCount, int &$textLength): array
    {
        if ($depth > self::MAX_DEPTH) {
            $this->fail('Content is nested too deeply.');
        }
        $type = $node['type'] ?? null;
        if (!is_string($type) || !in_array($type, self::ALLOWED_NODES, true)) {
            $this->fail('Content contains an unsupported element.');
        }
        $nodeCount++;
        if ($nodeCount > self::MAX_NODES) {
            $this->fail('Content contains too many elements.');
        }

        $sanitized = ['type' => $type];

        if ($type === 'text') {
            $text = $node['text'] ?? null;
            if (!is_string($text)) {
                $this->fail('Content contains an invalid text node.');
            }
            if (strlen($text) > self::MAX_NODE_TEXT_LENGTH) {
                $this->fail('Content contains an overly long text block.');
            }
            $textLength += mb_strlen($text, 'UTF-8');
            $sanitized['text'] = $text;
            $marks = $node['marks'] ?? null;
            if ($marks !== null) {
                if (!is_array($marks)) {
                    $this->fail('Content contains invalid formatting.');
                }
                $sanitizedMarks = [];
                foreach ($marks as $mark) {
                    if (!is_array($mark) || !is_string($mark['type'] ?? null)) {
                        $this->fail('Content contains invalid formatting.');
                    }
                    $markType = $mark['type'];
                    if (!in_array($markType, self::ALLOWED_MARKS, true)) {
                        $this->fail('Content contains an unsupported text style.');
                    }
                    if ($markType === 'link') {
                        $attrs = $mark['attrs'] ?? [];
                        $href = is_array($attrs) ? ($attrs['href'] ?? null) : null;
                        if (!is_string($href) || !ValidationRules::isLinkUrl($href)) {
                            $this->fail('Content contains an unsafe or invalid link.');
                        }
                        $sanitizedMarks[] = [
                            'type' => 'link',
                            'attrs' => [
                                'href' => $href,
                                'target' => '_blank',
                                'rel' => 'noopener noreferrer nofollow',
                            ],
                        ];
                    } else {
                        $sanitizedMarks[] = ['type' => $markType];
                    }
                }
                if ($sanitizedMarks !== []) {
                    $sanitized['marks'] = $sanitizedMarks;
                }
            }
            return $sanitized;
        }

        if (in_array($type, ['hardBreak', 'horizontalRule'], true)) {
            return $sanitized;
        }

        if ($type === 'image') {
            $attrs = $node['attrs'] ?? [];
            if (!is_array($attrs)) {
                $this->fail('Content contains an invalid image.');
            }
            $src = $attrs['src'] ?? null;
            if (!is_string($src) || (!ValidationRules::isHttpUrl($src) && !ValidationRules::isMediaPath($src))) {
                $this->fail('Content contains an unsafe or invalid image URL.');
            }
            $sanitizedAttrs = ['src' => $src];
            foreach (['alt', 'title'] as $key) {
                $value = $attrs[$key] ?? null;
                if ($value !== null && (!is_string($value) || mb_strlen($value, 'UTF-8') > 300)) {
                    $this->fail('Content contains invalid image metadata.');
                }
                $sanitizedAttrs[$key] = $value;
            }
            if (array_key_exists('mediaId', $attrs) && $attrs['mediaId'] !== null) {
                $mediaId = $attrs['mediaId'];
                if (is_string($mediaId) && ctype_digit($mediaId)) {
                    $mediaId = (int) $mediaId;
                }
                if (!is_int($mediaId) || $mediaId < 1) {
                    $this->fail('Content contains an invalid media reference.');
                }
                $sanitizedAttrs['mediaId'] = $mediaId;
            }
            if (array_key_exists('mediaToken', $attrs) && $attrs['mediaToken'] !== null) {
                $mediaToken = $attrs['mediaToken'];
                if (!is_string($mediaToken) || preg_match('/^[a-f0-9]{32}$/', $mediaToken) !== 1) {
                    $this->fail('Content contains an invalid media reference.');
                }
                $sanitizedAttrs['mediaToken'] = $mediaToken;
            }
            foreach (['width', 'height'] as $dimension) {
                if (!array_key_exists($dimension, $attrs) || $attrs[$dimension] === null) {
                    continue;
                }
                $value = $attrs[$dimension];
                if (is_string($value) && ctype_digit($value)) {
                    $value = (int) $value;
                }
                if (!is_int($value) || $value < 1 || $value > 20000) {
                    $this->fail('Content contains invalid image dimensions.');
                }
                $sanitizedAttrs[$dimension] = $value;
            }
            $sanitized['attrs'] = $sanitizedAttrs;
            return $sanitized;
        }

        if (in_array($type, ['heading', 'orderedList', 'codeBlock', 'tableCell', 'tableHeader'], true)) {
            $attrs = $node['attrs'] ?? [];
            if (!is_array($attrs)) {
                $attrs = [];
            }
            $safeAttrs = $this->sanitizeAttrs($type, $attrs);
            if ($safeAttrs !== []) {
                $sanitized['attrs'] = $safeAttrs;
            }
        }

        if (array_key_exists('content', $node)) {
            $children = $node['content'];
            if (!is_array($children)) {
                $this->fail('Content contains an invalid structure.');
            }
            $sanitizedChildren = [];
            foreach ($children as $child) {
                if (!is_array($child)) {
                    $this->fail('Content contains an invalid structure.');
                }
                if ($type === 'codeBlock' && ($child['type'] ?? null) !== 'text') {
                    $this->fail('Code blocks may only contain plain text.');
                }
                $sanitizedChildren[] = $this->sanitizeNode($child, $depth + 1, $nodeCount, $textLength);
            }
            if ($sanitizedChildren !== []) {
                $sanitized['content'] = $sanitizedChildren;
            }
        }

        return $sanitized;
    }

    /**
     * @param array<string, mixed> $attrs
     * @return array<string, mixed>
     */
    private function sanitizeAttrs(string $type, array $attrs): array
    {
        if ($type === 'heading') {
            $level = $attrs['level'] ?? 1;
            if (is_string($level) && ctype_digit($level)) {
                $level = (int) $level;
            }
            if (!is_int($level) || $level < 1 || $level > 3) {
                $this->fail('Headings must be H1, H2, or H3.');
            }
            return ['level' => $level];
        }

        if ($type === 'orderedList') {
            $start = $attrs['start'] ?? 1;
            if (is_string($start) && ctype_digit($start)) {
                $start = (int) $start;
            }
            if (!is_int($start) || $start < 1 || $start > 1000) {
                $this->fail('Ordered lists have an invalid start value.');
            }
            return ['start' => $start];
        }

        if ($type === 'codeBlock') {
            $language = $attrs['language'] ?? null;
            if ($language === null || $language === '') {
                return [];
            }
            if (!is_string($language) || preg_match('/^[A-Za-z0-9_+#.-]{1,30}$/', $language) !== 1) {
                $this->fail('Code blocks contain an invalid language.');
            }
            return ['language' => $language];
        }

        $safe = [];
        foreach (['colspan', 'rowspan'] as $key) {
            $value = $attrs[$key] ?? null;
            if ($value === null) {
                continue;
            }
            if (is_string($value) && ctype_digit($value)) {
                $value = (int) $value;
            }
            if (!is_int($value) || $value < 1 || $value > 20) {
                $this->fail('Table cells have an invalid span.');
            }
            $safe[$key] = $value;
        }
        return $safe;
    }

    private function fail(string $message): never
    {
        throw new ValidationException(['content' => $message]);
    }
}
