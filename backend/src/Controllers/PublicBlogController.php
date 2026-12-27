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
use App\Support\Locale;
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
        $locale = Locale::resolve($request);
        $result = $this->posts->listPublic($filters, $locale);

        return ApiResponse::success([
            'locale' => $locale,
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
        $locale = Locale::resolve($request);
        $result = $this->posts->publicPostWithRelated($slug, $locale);
        if ($result === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }

        return ApiResponse::success([
            'locale' => $locale,
            'post' => $result['post'],
            'related' => $result['related'],
        ], $requestId);
    }

    public function categories(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'categories' => $this->posts->publicCategories($locale),
        ], $requestId);
    }

    public function tags(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'tags' => $this->posts->publicTags($locale),
        ], $requestId);
    }
}
