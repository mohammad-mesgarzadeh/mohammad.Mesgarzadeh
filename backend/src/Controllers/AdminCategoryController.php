<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\CategoryRepository;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Validators\TaxonomyValidator;

final class AdminCategoryController
{
    public function __construct(
        private readonly CategoryRepository $categories,
        private readonly TaxonomyValidator $validator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $search = $this->searchTerm($request);
        $items = array_map(fn (array $row): array => $this->serialize($row), $this->categories->listAdmin($search));

        return ApiResponse::success(['categories' => $items], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validateCategory(JsonInput::object($request));
        if ($this->categories->existsSlug($data['slug'])) {
            throw new ValidationException(['slug' => 'This slug is already in use.']);
        }
        $id = $this->categories->create($data['name'], $data['slug'], $data['description']);
        $row = $this->categories->findById($id);

        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $existing = $this->categories->findById($id);
        if ($existing === null) {
            throw new HttpException(404, 'not_found', 'The requested category was not found.');
        }
        $data = $this->validator->validateCategory(JsonInput::object($request));
        if ($this->categories->existsSlug($data['slug'], $id)) {
            throw new ValidationException(['slug' => 'This slug is already in use.']);
        }
        $this->categories->update($id, $data['name'], $data['slug'], $data['description']);
        $row = $this->categories->findById($id);

        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $existing = $this->categories->findById($id);
        if ($existing === null) {
            throw new HttpException(404, 'not_found', 'The requested category was not found.');
        }
        if ($this->categories->countPosts($id) > 0) {
            throw new HttpException(
                409,
                'category_in_use',
                'This category is still assigned to articles. Reassign those articles before deleting it.',
            );
        }
        $this->categories->delete($id);

        return ApiResponse::success(['deleted' => true], $requestId);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function serialize(array $row): array
    {
        return [
            'id' => (int) ($row['id'] ?? 0),
            'name' => (string) ($row['name'] ?? ''),
            'slug' => (string) ($row['slug'] ?? ''),
            'description' => isset($row['description']) ? (string) $row['description'] : null,
            'postCount' => (int) ($row['post_count'] ?? 0),
            'createdAt' => (string) ($row['created_at'] ?? ''),
            'updatedAt' => (string) ($row['updated_at'] ?? ''),
        ];
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): int
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || preg_match('/^[1-9][0-9]*$/', $raw) !== 1) {
            throw new HttpException(404, 'not_found', 'The requested category was not found.');
        }
        return (int) $raw;
    }

    private function searchTerm(Request $request): ?string
    {
        $query = $request->query();
        $raw = $query['q'] ?? null;
        if ($raw === null || $raw === '') {
            return null;
        }
        if (!is_string($raw)) {
            throw new ValidationException(['q' => 'Invalid search query.']);
        }
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }
        if (mb_strlen($trimmed, 'UTF-8') > 100) {
            throw new ValidationException(['q' => 'Search query must be 100 characters or fewer.']);
        }
        return $trimmed;
    }
}
