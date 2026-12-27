<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\SkillRepository;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Validators\SkillValidator;

final class AdminSkillCategoryController
{
    public function __construct(
        private readonly SkillRepository $skills,
        private readonly SkillValidator $validator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $items = array_map(static fn (array $row): array => [
            'id' => (string) $row['id'],
            'title' => (string) $row['title'],
            'description' => (string) $row['description'],
            'displayOrder' => (int) $row['display_order'],
            'skillCount' => (int) ($row['skill_count'] ?? 0),
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ], $this->skills->categories());
        return ApiResponse::success(['categories' => $items], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validateCategory(JsonInput::object($request), true);
        if ($this->skills->findCategory($data['id']) !== null) {
            throw new ValidationException(['id' => 'This category ID is already in use.']);
        }
        $this->skills->createCategory($data['id'], $data['title'], $data['description'], $data['display_order']);
        $row = $this->skills->findCategory($data['id']);
        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->skills->findCategory($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested skill category was not found.');
        }
        $data = $this->validator->validateCategory(JsonInput::object($request), false);
        $this->skills->updateCategory($id, $data['title'], $data['description'], $data['display_order']);
        $row = $this->skills->findCategory($id);
        return ApiResponse::success(['category' => $this->serialize($row ?? [])], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->skills->findCategory($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested skill category was not found.');
        }
        if ($this->skills->categoryUsageCount($id) > 0) {
            throw new HttpException(409, 'skill_category_in_use', 'This category still contains skills. Reassign or delete those skills first.');
        }
        $this->skills->deleteCategory($id);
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
            'title' => (string) $row['title'],
            'description' => (string) $row['description'],
            'displayOrder' => (int) $row['display_order'],
            'skillCount' => $this->skills->categoryUsageCount((string) $row['id']),
        ];
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): string
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || $raw === '') {
            throw new HttpException(404, 'not_found', 'The requested skill category was not found.');
        }
        return $raw;
    }
}
