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
        private readonly ?TranslationService $translations = null,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function export(?string $mediaDirectory = null, string $locale = 'en'): array
    {
        $tokens = [];
        $data = $this->buildBlogData($tokens, $locale);
        $data['locale'] = $locale;
        $data['media'] = $this->mediaExporter !== null ? $this->mediaExporter->export($tokens, $mediaDirectory) : [];
        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    public function exportPortfolio(?string $mediaDirectory = null, string $locale = 'en'): array
    {
        if ($this->portfolio === null) {
            throw new RuntimeException('Portfolio exporter is not configured.');
        }
        $tokens = [];
        $data = $this->buildPortfolioData($tokens, $locale);
        $data['locale'] = $locale;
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

        if ($this->translations !== null) {
            $faTokens = [];
            $faBlog = $this->buildBlogData($faTokens, 'fa');
            $faPortfolio = $this->buildPortfolioData($faTokens, 'fa');
            $faSite = null;
            if ($sitePath !== null && $this->profile !== null && $this->settings !== null) {
                $faSite = $this->buildSiteData($faTokens, 'fa');
            }
            $faBlog['locale'] = 'fa';
            $faPortfolio['locale'] = 'fa';
            $faBlog['media'] = $media;
            $faPortfolio['media'] = $media;
            $this->writeJson($this->localizedPath($blogPath, 'fa'), $faBlog);
            $this->writeJson($this->localizedPath($portfolioPath, 'fa'), $faPortfolio);
            if ($faSite !== null && $sitePath !== null) {
                $faSite['locale'] = 'fa';
                $faSite['media'] = $media;
                $this->writeJson($this->localizedPath($sitePath, 'fa'), $faSite);
            }
        }
    }

    private function localizedPath(string $path, string $locale): string
    {
        $info = pathinfo($path);
        $extension = isset($info['extension']) ? '.' . $info['extension'] : '';
        $filename = $info['filename'] ?? basename($path);
        return ($info['dirname'] ?? '.') . DIRECTORY_SEPARATOR . $filename . '.' . $locale . $extension;
    }

    /**
     * @return array<string, mixed>
     */
    public function exportSite(string $locale = 'en'): array
    {
        if ($this->profile === null || $this->settings === null) {
            throw new RuntimeException('Site settings exporter is not configured.');
        }
        $tokens = [];
        return $this->buildSiteData($tokens, $locale);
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
        $entries = [];
        $staticPaths = ['', 'about', 'services', 'projects', 'blog', 'contact'];
        foreach ($staticPaths as $path) {
            $enUrl = $path === '' ? $origin . '/' : $origin . '/' . $path;
            $faUrl = $path === '' ? $origin . '/fa/' : $origin . '/fa/' . $path;
            $entries[] = ['loc' => $enUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
            $entries[] = ['loc' => $faUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
        }
        $translationRepo = $this->translations?->repository();
        foreach ($this->portfolio->publicProjects() as $project) {
            $baseSlug = (string) $project['slug'];
            $enUrl = $origin . '/projects/' . rawurlencode($baseSlug);
            $faTranslation = $translationRepo?->findPublished('project', (string) ($project['id'] ?? ''), 'fa');
            if ($faTranslation === null && $this->translations !== null) {
                // Locate the id by base slug for rows returned without an id.
                $map = $this->portfolio->publicProjects('fa');
                foreach ($map as $item) {
                    if (($item['sourceSlug'] ?? '') === $baseSlug && ($item['translationAvailable'] ?? false)) {
                        $faSlug = (string) ($item['slug'] ?? $baseSlug);
                        $faEntry = $item;
                        $faUrl = $origin . '/fa/projects/' . rawurlencode($faSlug);
                        $entries[] = ['loc' => $enUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
                        $entries[] = ['loc' => $faUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
                        break;
                    }
                }
                continue;
            }
            if ($faTranslation !== null) {
                $faSlug = is_string($faTranslation['slug'] ?? null) && $faTranslation['slug'] !== '' ? (string) $faTranslation['slug'] : $baseSlug;
                $faUrl = $origin . '/fa/projects/' . rawurlencode($faSlug);
                $entries[] = ['loc' => $enUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
                $entries[] = ['loc' => $faUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
            } else {
                $entries[] = ['loc' => $enUrl, 'alternates' => []];
            }
        }
        foreach ($this->posts->exportPublished() as $post) {
            $baseSlug = (string) $post['slug'];
            $enUrl = $origin . '/blog/' . rawurlencode($baseSlug);
            $entries[] = ['loc' => $enUrl, 'alternates' => []];
        }
        if ($this->translations !== null) {
            foreach ($this->posts->exportPublished('fa') as $post) {
                if (($post['translationAvailable'] ?? false) === true) {
                    $faUrl = $origin . '/fa/blog/' . rawurlencode((string) $post['slug']);
                    $enUrl = $origin . '/blog/' . rawurlencode((string) ($post['sourceSlug'] ?? $post['slug']));
                    $entries[] = ['loc' => $faUrl, 'alternates' => ['en' => $enUrl, 'fa' => $faUrl, 'x-default' => $enUrl]];
                }
            }
        }
        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
        $seen = [];
        foreach ($entries as $entry) {
            if (isset($seen[$entry['loc']])) {
                continue;
            }
            $seen[$entry['loc']] = true;
            $xml .= '  <url>' . "\n" . '    <loc>' . htmlspecialchars($entry['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</loc>' . "\n";
            foreach ($entry['alternates'] as $hreflang => $href) {
                $xml .= '    <xhtml:link rel="alternate" hreflang="' . htmlspecialchars($hreflang, ENT_XML1 | ENT_QUOTES, 'UTF-8') . '" href="' . htmlspecialchars($href, ENT_XML1 | ENT_QUOTES, 'UTF-8') . '" />' . "\n";
            }
            $xml .= '    <changefreq>monthly</changefreq>' . "\n" . '  </url>' . "\n";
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
    private function buildSiteData(array &$tokens, string $locale = 'en'): array
    {
        if ($this->profile === null || $this->settings === null) {
            throw new RuntimeException('Site settings exporter is not configured.');
        }
        $profile = $this->profile->publicProfile($locale);
        $profile['avatarUrl'] = $this->rewriteMediaUrl((string) ($profile['avatarUrl'] ?? ''), $tokens);
        $settings = $this->settings->publicSettings($locale);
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
    private function buildBlogData(array &$tokens, string $locale = 'en'): array
    {
        $rawPosts = $this->posts->exportPublished($locale);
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
    private function buildPortfolioData(array &$tokens, string $locale = 'en'): array
    {
        if ($this->portfolio === null) {
            throw new RuntimeException('Portfolio exporter is not configured.');
        }
        $projects = [];
        foreach ($this->portfolio->publicProjects($locale) as $project) {
            $project['image'] = $this->rewriteMediaUrl((string) ($project['image'] ?? ''), $tokens);
            $projects[] = $project;
        }
        $skillData = $this->portfolio->publicSkills($locale);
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
            'projectCategories' => $this->portfolio->projectCategories($locale),
            'services' => $this->portfolio->publicServices($locale),
            'skillGroups' => $skillData['groups'],
            'skills' => $skillData['skills'],
            'skillCategories' => $this->portfolio->publicSkillCategories($locale),
            'experiences' => $this->portfolio->publicExperiences($locale),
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
