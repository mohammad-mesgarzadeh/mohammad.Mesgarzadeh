<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\CategoryRepository;
use App\Repositories\TagRepository;
use App\Services\PostService;
use App\Support\ApiResponse;
use App\Support\Pagination;
use App\Validators\PostQueryValidator;

final class PublicBlogController
{
    public function __construct(
        private readonly PostService $posts,
        private readonly CategoryRepository $categories,
        private readonly TagRepository $tags,
        private readonly PostQueryValidator $validator,
    ) {
    }

    public function posts(Request $request, string $requestId): Response
    {
        $filters = $this->validator->validatePublic($request->query());
        $result = $this->posts->listPublic($filters);

        return ApiResponse::success([
            'posts' => $result['posts'],
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function post(Request $request, string $requestId, array $params = []): Response
    {
        $slug = $params['slug'] ?? '';
        $row = $this->posts->findPublicRowBySlug($slug);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }

        return ApiResponse::success([
            'post' => $this->posts->serializePublicDetail($row),
            'related' => $this->posts->relatedPublic($row),
        ], $requestId);
    }

    public function categories(Request $request, string $requestId): Response
    {
        $items = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'description' => $row['description'] === null ? null : (string) $row['description'],
            'postCount' => (int) $row['post_count'],
        ], $this->categories->listPublic());

        return ApiResponse::success(['categories' => $items], $requestId);
    }

    public function tags(Request $request, string $requestId): Response
    {
        $items = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'slug' => (string) $row['slug'],
            'postCount' => (int) $row['post_count'],
        ], $this->tags->listPublic());

        return ApiResponse::success(['tags' => $items], $requestId);
    }
}
