<?php

declare(strict_types=1);

namespace App\Services;

use RuntimeException;

final class StaticContentExporter
{
    public function __construct(private readonly PostService $posts)
    {
    }

    /**
     * @return array<string, mixed>
     */
    public function export(): array
    {
        $posts = $this->posts->exportPublished();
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

        return [
            'schemaVersion' => 1,
            'generatedAt' => gmdate('c'),
            'posts' => $posts,
            'categories' => $categoryList,
            'tags' => $tagList,
        ];
    }

    public function writeToFile(string $path): void
    {
        $directory = dirname($path);
        if (!is_dir($directory) && !@mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('Unable to create the export directory.');
        }

        $json = json_encode(
            $this->export(),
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
}
