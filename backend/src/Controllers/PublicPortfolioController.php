<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\PortfolioService;
use App\Support\ApiResponse;

final class PublicPortfolioController
{
    public function __construct(private readonly PortfolioService $portfolio)
    {
    }

    public function projects(Request $request, string $requestId): Response
    {
        return ApiResponse::success([
            'projects' => $this->portfolio->publicProjects(),
            'categories' => $this->portfolio->projectCategories(),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function project(Request $request, string $requestId, array $params = []): Response
    {
        $slug = $params['slug'] ?? '';
        $project = $this->portfolio->publicProjectBySlug($slug);
        if ($project === null) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        $all = $this->portfolio->publicProjects();
        $next = null;
        foreach ($all as $index => $item) {
            if ($item['slug'] === $project['slug']) {
                $next = $all[($index + 1) % count($all)] ?? null;
                if ($next !== null && $next['slug'] === $project['slug']) {
                    $next = null;
                }
                break;
            }
        }
        return ApiResponse::success(['project' => $project, 'nextProject' => $next], $requestId);
    }

    public function services(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['services' => $this->portfolio->publicServices()], $requestId);
    }

    public function skills(Request $request, string $requestId): Response
    {
        return ApiResponse::success($this->portfolio->publicSkills(), $requestId);
    }

    public function skillCategories(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['categories' => $this->portfolio->publicSkillCategories()], $requestId);
    }

    public function experiences(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['experiences' => $this->portfolio->publicExperiences()], $requestId);
    }
}
