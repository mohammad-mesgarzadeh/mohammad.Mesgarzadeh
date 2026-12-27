<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\ProjectRepository;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Validators\ProjectCategoryValidator;

final class AdminProjectCategoryController
{
    public function __construct(
        private readonly ProjectRepository $projects,
        private readonly ProjectCategoryValidator $validator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $items = array_map(fn (array $row): array => [
            'id' => (string) $row['id'],
            'label' => (string) $row['label'],
            'shortLabel' => (string) $row['short_label'],
            'displayOrder' => (int) $row['display_order'],
            'projectCount' => $this->projects->categoryUsageCount((string) $row['id']),
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ], $this->projects->categories());
        return ApiResponse::success(['categories' => $items], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validate(JsonInput::object($request), true);
        if ($this->projects->findCategory($data['id']) !== null) {
            throw new \App\Core\Exceptions\ValidationException(['id' => 'This category ID is already in use.']);
        }
        $this->projects->createCategory($data['id'], $data['label'], $data['short_label'], $data['display_order']);
        $row = $this->projects->findCategory($data['id']);
        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->projects->findCategory($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested project category was not found.');
        }
        $data = $this->validator->validate(JsonInput::object($request), false);
        $this->projects->updateCategory($id, $data['label'], $data['short_label'], $data['display_order']);
        $row = $this->projects->findCategory($id);
        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->projects->findCategory($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested project category was not found.');
        }
        if ($this->projects->categoryUsageCount($id) > 0) {
            throw new HttpException(409, 'project_category_in_use', 'This category is still assigned to projects.');
        }
        $this->projects->deleteCategory($id);
        return ApiResponse::success(['deleted' => true], $requestId);
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function serialize(array $row): array
    {
        if ($row === []) {
            return [];
        }
        return [
            'id' => (string) $row['id'],
            'label' => (string) $row['label'],
            'shortLabel' => (string) $row['short_label'],
            'displayOrder' => (int) $row['display_order'],
            'projectCount' => $this->projects->categoryUsageCount((string) $row['id']),
        ];
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): string
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || $raw === '') {
            throw new HttpException(404, 'not_found', 'The requested project category was not found.');
        }
        return $raw;
    }
}
