<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Repositories\ContactRepository;
use App\Repositories\ExperienceRepository;
use App\Repositories\PostRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\ServiceRepository;
use App\Repositories\SkillRepository;
use App\Support\ApiResponse;

final class AdminDashboardController
{
    public function __construct(
        private readonly ContactRepository $repository,
        private readonly PostRepository $posts,
        private readonly ProjectRepository $projects,
        private readonly ServiceRepository $services,
        private readonly SkillRepository $skills,
        private readonly ExperienceRepository $experiences,
    ) {
    }

    public function handle(Request $request, string $requestId): Response
    {
        $counts = $this->repository->statusCounts();
        $total = $counts['new'] + $counts['read'] + $counts['archived'];

        $distribution = [];
        foreach (['new', 'read', 'archived'] as $status) {
            $distribution[] = [
                'status' => $status,
                'count' => $counts[$status],
                'percentage' => $total > 0 ? round(($counts[$status] / $total) * 100, 1) : 0.0,
            ];
        }

        $recent = array_map(function (array $row): array {
            return [
                'id' => (int) $row['id'],
                'name' => (string) $row['name'],
                'email' => (string) $row['email'],
                'subject' => (string) $row['subject'],
                'service' => (string) $row['service'],
                'status' => (string) $row['status'],
                'createdAt' => (string) $row['created_at'],
            ];
        }, $this->repository->recent(5));

        $postCounts = $this->posts->statusCounts();
        $recentPosts = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'slug' => (string) $row['slug'],
            'status' => (string) $row['status'],
            'updatedAt' => (string) $row['updated_at'],
        ], $this->posts->recentUpdates(5));

        return ApiResponse::success([
            'counts' => [
                'total' => $total,
                'new' => $counts['new'],
                'read' => $counts['read'],
                'archived' => $counts['archived'],
            ],
            'statusDistribution' => $distribution,
            'recentMessages' => $recent,
            'latestInquiryAt' => $this->repository->latestCreatedAt(),
            'posts' => [
                'counts' => $postCounts,
                'latestPublishedAt' => $this->posts->latestPublishedAt(),
                'recentUpdates' => $recentPosts,
            ],
            'content' => $this->contentMetrics(),
        ], $requestId);
    }

    /**
     * @return array<string, mixed>
     */
    private function contentMetrics(): array
    {
        $projectCounts = $this->projects->statusCounts();
        $serviceCounts = $this->services->statusCounts();
        $skillCounts = $this->skills->statusCounts();
        $experienceCounts = $this->experiences->statusCounts();

        $updates = [];
        foreach ($this->projects->recentUpdates(5) as $row) {
            $updates[] = [
                'type' => 'project',
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'status' => (string) $row['status'],
                'updatedAt' => (string) $row['updated_at'],
            ];
        }
        foreach ($this->services->recentUpdates(5) as $row) {
            $updates[] = [
                'type' => 'service',
                'id' => (string) $row['id'],
                'title' => (string) $row['title'],
                'status' => (int) $row['is_active'] === 1 ? 'active' : 'inactive',
                'updatedAt' => (string) $row['updated_at'],
            ];
        }
        foreach ($this->skills->recentUpdates(5) as $row) {
            $updates[] = [
                'type' => 'skill',
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'status' => (int) $row['is_active'] === 1 ? 'active' : 'inactive',
                'updatedAt' => (string) $row['updated_at'],
            ];
        }
        foreach ($this->experiences->recentUpdates(5) as $row) {
            $updates[] = [
                'type' => 'experience',
                'id' => (int) $row['id'],
                'title' => (string) $row['title'],
                'status' => (string) $row['status'],
                'updatedAt' => (string) $row['updated_at'],
            ];
        }
        usort($updates, static fn (array $a, array $b): int => strcmp($b['updatedAt'], $a['updatedAt']));
        $updates = array_slice($updates, 0, 8);

        return [
            'projects' => $projectCounts,
            'services' => $serviceCounts,
            'skills' => $skillCounts,
            'experiences' => $experienceCounts,
            'latestUpdates' => $updates,
        ];
    }
}
