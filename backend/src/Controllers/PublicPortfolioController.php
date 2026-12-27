<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\PortfolioService;
use App\Support\ApiResponse;
use App\Support\Locale;

final class PublicPortfolioController
{
    public function __construct(private readonly PortfolioService $portfolio)
    {
    }

    public function projects(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'projects' => $this->portfolio->publicProjects($locale),
            'categories' => $this->portfolio->projectCategories($locale),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function project(Request $request, string $requestId, array $params = []): Response
    {
        $slug = $params['slug'] ?? '';
        $locale = Locale::resolve($request);
        $project = $this->portfolio->publicProjectBySlug($slug, $locale);
        if ($project === null) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        $all = $this->portfolio->publicProjects($locale);
        $next = null;
        foreach ($all as $index => $item) {
            if ($item['sourceSlug'] === $project['sourceSlug']) {
                $next = $all[($index + 1) % count($all)] ?? null;
                if ($next !== null && $next['sourceSlug'] === $project['sourceSlug']) {
                    $next = null;
                }
                break;
            }
        }
        return ApiResponse::success([
            'locale' => $locale,
            'project' => $project,
            'nextProject' => $next,
        ], $requestId);
    }

    public function services(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'services' => $this->portfolio->publicServices($locale),
        ], $requestId);
    }

    public function skills(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success(['locale' => $locale] + $this->portfolio->publicSkills($locale), $requestId);
    }

    public function skillCategories(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'categories' => $this->portfolio->publicSkillCategories($locale),
        ], $requestId);
    }

    public function experiences(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'experiences' => $this->portfolio->publicExperiences($locale),
        ], $requestId);
    }
}
