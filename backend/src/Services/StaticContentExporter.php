<?php

declare(strict_types=1);

namespace App\Services;

use RuntimeException;

final class StaticContentExporter
{
    public function __construct(
        private readonly PostService $posts,
        private readonly ?StaticMediaExporter $mediaExporter = null,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function export(?string $mediaDirectory = null): array
    {
        $rawPosts = $this->posts->exportPublished();
        $tokens = [];
        $posts = [];
        foreach ($rawPosts as $post) {
            $posts[] = $this->rewritePost($post, $tokens);
        }
        $categories = [];
        $tags = [];

        foreach ($posts as $post) {
            if (isset($post['category']) && is_array($post['category'])) {
                $slug = (string) ($post['category']['slug'] ?? '');
                if ($slug !== '') {
                    $categories[$slug] = [
                        'name' => (string) ($post['category']['name'] ?? ''),
                        'slug' => $slug,
                    ];
                }
            }
            foreach ($post['tags'] ?? [] as $tag) {
                $slug = (string) ($tag['slug'] ?? '');
                if ($slug !== '') {
                    $tags[$slug] = [
                        'name' => (string) ($tag['name'] ?? ''),
                        'slug' => $slug,
                    ];
                }
            }
        }

        $categoryList = array_values($categories);
        $tagList = array_values($tags);
        usort($categoryList, static fn (array $a, array $b): int => strcmp($a['name'], $b['name']));
        usort($tagList, static fn (array $a, array $b): int => strcmp($a['name'], $b['name']));
        $media = $this->mediaExporter !== null ? $this->mediaExporter->export($tokens, $mediaDirectory) : [];

        return [
            'schemaVersion' => 1,
            'generatedAt' => gmdate('c'),
            'posts' => $posts,
            'categories' => $categoryList,
            'tags' => $tagList,
            'media' => $media,
        ];
    }

    public function writeToFile(string $path, ?string $mediaDirectory = null): void
    {
        $directory = dirname($path);
        if (!is_dir($directory) && !@mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('Unable to create the export directory.');
        }
        $mediaDirectory ??= $directory . DIRECTORY_SEPARATOR . 'media';

        $json = json_encode(
            $this->export($mediaDirectory),
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR,
        );

        $temporary = tempnam($directory, '.blog-export-');
        if ($temporary === false) {
            throw new RuntimeException('Unable to create a temporary export file.');
        }

        try {
            if (file_put_contents($temporary, $json . PHP_EOL, LOCK_EX) === false) {
                throw new RuntimeException('Unable to write the static content export.');
            }
            @chmod($temporary, 0644);
            if (!rename($temporary, $path)) {
                throw new RuntimeException('Unable to move the static content export into place.');
            }
        } catch (\Throwable $exception) {
            if (is_file($temporary)) {
                @unlink($temporary);
            }
            throw $exception;
        }
    }

    /**
     * @param array<string, mixed> $post
     * @param list<string> $tokens
     * @return array<string, mixed>
     */
    private function rewritePost(array $post, array &$tokens): array
    {
        if (isset($post['coverImageUrl']) && is_string($post['coverImageUrl'])) {
            $post['coverImageUrl'] = $this->rewriteMediaUrl($post['coverImageUrl'], $tokens);
        }
        if (isset($post['content']) && is_array($post['content'])) {
            $post['content'] = $this->rewriteContentNode($post['content'], $tokens);
        }
        return $post;
    }

    /**
     * @param array<string, mixed> $node
     * @param list<string> $tokens
     * @return array<string, mixed>
     */
    private function rewriteContentNode(array $node, array &$tokens): array
    {
        if (($node['type'] ?? null) === 'image' && isset($node['attrs']) && is_array($node['attrs'])) {
            $attrs = $node['attrs'];
            if (isset($attrs['mediaToken']) && is_string($attrs['mediaToken']) && preg_match('/^[a-f0-9]{32}$/', $attrs['mediaToken']) === 1) {
                $tokens[] = $attrs['mediaToken'];
            }
            if (isset($attrs['src']) && is_string($attrs['src'])) {
                $attrs['src'] = $this->rewriteMediaUrl($attrs['src'], $tokens);
            }
            $node['attrs'] = $attrs;
        }
        if (isset($node['content']) && is_array($node['content'])) {
            $children = [];
            foreach ($node['content'] as $child) {
                $children[] = is_array($child) ? $this->rewriteContentNode($child, $tokens) : $child;
            }
            $node['content'] = $children;
        }
        return $node;
    }

    /**
     * @param list<string> $tokens
     */
    private function rewriteMediaUrl(string $url, array &$tokens): string
    {
        if (preg_match('#^/media/([a-f0-9]{32})/(thumb|medium|large)$#', $url, $matches) === 1) {
            $tokens[] = $matches[1];
            return 'media/' . $matches[1] . '/' . $matches[2] . '.webp';
        }
        return $url;
    }
}
