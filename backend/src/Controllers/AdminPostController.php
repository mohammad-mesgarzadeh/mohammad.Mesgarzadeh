<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\PostService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\PostQueryValidator;

final class AdminPostController
{
    public function __construct(
        private readonly PostService $posts,
        private readonly PostQueryValidator $validator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->validator->validateAdmin($request->query());
        $result = $this->posts->listAdmin($filters);

        return ApiResponse::success([
            'posts' => $result['posts'],
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $payload = JsonInput::object($request);
        $post = $this->posts->create($payload);

        return ApiResponse::success(['post' => $post], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $post = $this->posts->findAdmin($this->requireId($params));
        if ($post === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }

        return ApiResponse::success(['post' => $post], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $payload = JsonInput::object($request);
        $post = $this->posts->update($id, $payload);

        return ApiResponse::success(['post' => $post], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function status(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $payload = JsonInput::object($request);
        $status = $payload['status'] ?? null;
        if (!is_string($status) || $status === '') {
            throw new ValidationException(['status' => 'Status must be draft, published, or archived.']);
        }
        $post = $this->posts->changeStatus($id, $status);

        return ApiResponse::success(['post' => $post], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function preview(Request $request, string $requestId, array $params = []): Response
    {
        $post = $this->posts->findAdmin($this->requireId($params));
        if ($post === null) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }

        return ApiResponse::success(['post' => $post, 'preview' => true], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): int
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || preg_match('/^[1-9][0-9]*$/', $raw) !== 1) {
            throw new HttpException(404, 'not_found', 'The requested article was not found.');
        }
        return (int) $raw;
    }
}
