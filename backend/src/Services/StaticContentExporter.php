<?php

declare(strict_types=1);

namespace App\Services;

use RuntimeException;

final class StaticContentExporter
{
    public function __construct(
        private readonly PostService $posts,
        private readonly ?StaticMediaExporter $mediaExporter = null,
        private readonly ?PortfolioService $portfolio = null,
        private readonly ?ProfileService $profile = null,
        private readonly ?SettingsService $settings = null,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function export(?string $mediaDirectory = null): array
    {
        $tokens = [];
        $data = $this->buildBlogData($tokens);
        $data['media'] = $this->mediaExporter !== null ? $this->mediaExporter->export($tokens, $mediaDirectory) : [];
        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    public function exportPortfolio(?string $mediaDirectory = null): array
    {
        if ($this->portfolio === null) {
            throw new RuntimeException('Portfolio exporter is not configured.');
        }
        $tokens = [];
        $data = $this->buildPortfolioData($tokens);
        $data['media'] = $this->mediaExporter !== null ? $this->mediaExporter->export($tokens, $mediaDirectory) : [];
        return $data;
    }

    public function writeToFile(string $path, ?string $mediaDirectory = null): void
    {
        $directory = dirname($path);
        $mediaDirectory ??= $directory . DIRECTORY_SEPARATOR . 'media';
        $this->writeJson($path, $this->export($mediaDirectory));
    }

    public function writePortfolioToFile(string $path, ?string $mediaDirectory = null): void
    {
        $directory = dirname($path);
        $mediaDirectory ??= $directory . DIRECTORY_SEPARATOR . 'media';
        $this->writeJson($path, $this->exportPortfolio($mediaDirectory));
    }

    public function writeCombined(string $blogPath, string $portfolioPath, ?string $mediaDirectory = null, ?string $sitePath = null): void
    {
        if ($this->portfolio === null) {
            $this->writeToFile($blogPath, $mediaDirectory);
            return;
        }
        $directory = dirname($blogPath);
        $mediaDirectory ??= $directory . DIRECTORY_SEPARATOR . 'media';
        $tokens = [];
        $blog = $this->buildBlogData($tokens);
        $portfolio = $this->buildPortfolioData($tokens);
        $site = null;
        if ($sitePath !== null && $this->profile !== null && $this->settings !== null) {
            $site = $this->buildSiteData($tokens);
        }
        $media = $this->mediaExporter !== null ? $this->mediaExporter->export($tokens, $mediaDirectory) : [];
        $blog['media'] = $media;
        $portfolio['media'] = $media;
        $this->writeJson($blogPath, $blog);
        $this->writeJson($portfolioPath, $portfolio);
        if ($site !== null && $sitePath !== null) {
            $site['media'] = $media;
            $this->writeJson($sitePath, $site);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function exportSite(): array
    {
        if ($this->profile === null || $this->settings === null) {
            throw new RuntimeException('Site settings exporter is not configured.');
        }
        $tokens = [];
        return $this->buildSiteData($tokens);
    }

    public function writeSiteMeta(string $publicDir): void
    {
        if ($this->portfolio === null || $this->settings === null) {
            throw new RuntimeException('Site settings exporter is not configured.');
        }
        $publicDir = rtrim($publicDir, '/\\');
        if (!is_dir($publicDir) && !@mkdir($publicDir, 0775, true) && !is_dir($publicDir)) {
            throw new RuntimeException('Unable to create the public directory for sitemap metadata.');
        }
        $settings = $this->settings->publicSettings();
        $seo = $settings['seo'];
        $origin = rtrim((string) $seo['canonicalOrigin'], '/');
        $urls = [];
        foreach (['', 'about', 'services', 'projects', 'blog', 'contact'] as $path) {
            $urls[] = $path === '' ? $origin . '/' : $origin . '/' . $path;
        }
        foreach ($this->portfolio->publicProjects() as $project) {
            $urls[] = $origin . '/projects/' . rawurlencode((string) $project['slug']);
        }
        foreach ($this->posts->exportPublished() as $post) {
            $urls[] = $origin . '/blog/' . rawurlencode((string) $post['slug']);
        }
        $urls = array_values(array_unique($urls));
        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        foreach ($urls as $url) {
            $xml .= '  <url>' . "\n" . '    <loc>' . htmlspecialchars($url, ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</loc>' . "\n" . '    <changefreq>monthly</changefreq>' . "\n" . '  </url>' . "\n";
        }
        $xml .= '</urlset>' . "\n";
        $robots = !empty($seo['indexable'])
            ? "User-agent: *\nAllow: /\n\nSitemap: " . $origin . "/sitemap.xml\n"
            : "User-agent: *\nDisallow: /\n";
        $this->writeTextAtomic($publicDir . '/sitemap.xml', $xml);
        $this->writeTextAtomic($publicDir . '/robots.txt', $robots);
    }

    /**
     * @param list<string> $tokens
     * @return array<string, mixed>
     */
    private function buildSiteData(array &$tokens): array
    {
        if ($this->profile === null || $this->settings === null) {
            throw new RuntimeException('Site settings exporter is not configured.');
        }
        $profile = $this->profile->publicProfile();
        $profile['avatarUrl'] = $this->rewriteMediaUrl((string) ($profile['avatarUrl'] ?? ''), $tokens);
        $settings = $this->settings->publicSettings();
        $identity = $settings['identity'];
        $identity['logoUrl'] = $identity['logoUrl'] !== null ? $this->rewriteMediaUrl((string) $identity['logoUrl'], $tokens) : null;
        $identity['faviconUrl'] = $identity['faviconUrl'] !== null ? $this->rewriteMediaUrl((string) $identity['faviconUrl'], $tokens) : null;
        $seo = $settings['seo'];
        $seo['ogImageUrl'] = $seo['ogImageUrl'] !== null ? $this->rewriteMediaUrl((string) $seo['ogImageUrl'], $tokens) : null;
        return [
            'schemaVersion' => 1,
            'generatedAt' => gmdate('c'),
            'profile' => $profile,
            'identity' => $identity,
            'seo' => $seo,
            'socialLinks' => $settings['socialLinks'],
        ];
    }

    private function writeTextAtomic(string $path, string $content): void
    {
        $temporary = tempnam(dirname($path), '.meta-export-');
        if ($temporary === false) {
            throw new RuntimeException('Unable to create a temporary metadata file.');
        }
        try {
            if (file_put_contents($temporary, $content, LOCK_EX) === false) {
                throw new RuntimeException('Unable to write generated metadata.');
            }
            @chmod($temporary, 0644);
            if (!rename($temporary, $path)) {
                throw new RuntimeException('Unable to move generated metadata into place.');
            }
        } catch (\Throwable $exception) {
            if (is_file($temporary)) {
                @unlink($temporary);
            }
            throw $exception;
        }
    }

    /**
     * @param list<string> $tokens
     * @return array<string, mixed>
     */
    private function buildBlogData(array &$tokens): array
    {
        $rawPosts = $this->posts->exportPublished();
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

        return [
            'schemaVersion' => 1,
            'generatedAt' => gmdate('c'),
            'posts' => $posts,
            'categories' => $categoryList,
            'tags' => $tagList,
        ];
    }

    /**
     * @param list<string> $tokens
     * @return array<string, mixed>
     */
    private function buildPortfolioData(array &$tokens): array
    {
        if ($this->portfolio === null) {
            throw new RuntimeException('Portfolio exporter is not configured.');
        }
        $projects = [];
        foreach ($this->portfolio->publicProjects() as $project) {
            $project['image'] = $this->rewriteMediaUrl((string) ($project['image'] ?? ''), $tokens);
            $projects[] = $project;
        }
        $skillData = $this->portfolio->publicSkills();
        foreach ($skillData['groups'] as &$group) {
            foreach ($group['skills'] as &$skill) {
                $skill['logo'] = $this->rewriteMediaUrl((string) ($skill['logo'] ?? ''), $tokens);
                if (isset($skill['icon']) && is_string($skill['icon'])) {
                    $skill['icon'] = $this->rewriteMediaUrl($skill['icon'], $tokens);
                }
            }
            unset($skill);
        }
        unset($group);

        return [
            'schemaVersion' => 1,
            'generatedAt' => gmdate('c'),
            'projects' => $projects,
            'projectCategories' => $this->portfolio->projectCategories(),
            'services' => $this->portfolio->publicServices(),
            'skillGroups' => $skillData['groups'],
            'skills' => $skillData['skills'],
            'skillCategories' => $this->portfolio->publicSkillCategories(),
            'experiences' => $this->portfolio->publicExperiences(),
        ];
    }

    /**
     * @param array<string, mixed> $data
     */
    private function writeJson(string $path, array $data): void
    {
        $directory = dirname($path);
        if (!is_dir($directory) && !@mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('Unable to create the export directory.');
        }
        $json = json_encode(
            $data,
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR,
        );
        $temporary = tempnam($directory, '.content-export-');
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
