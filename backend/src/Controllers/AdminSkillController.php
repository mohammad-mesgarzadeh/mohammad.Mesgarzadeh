<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\SkillRepository;
use App\Services\PortfolioService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\PortfolioQueryValidator;
use App\Validators\SkillValidator;

final class AdminSkillController
{
    public function __construct(
        private readonly SkillRepository $skills,
        private readonly PortfolioService $portfolio,
        private readonly SkillValidator $validator,
        private readonly PortfolioQueryValidator $queryValidator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->queryValidator->validateSkills($request->query());
        $result = $this->skills->paginateAdmin($filters);
        return ApiResponse::success([
            'skills' => array_map(fn (array $row): array => $this->portfolio->serializeAdminSkill($row), $result['items']),
            'categories' => $this->portfolio->publicSkillCategories(),
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $row = $this->requireRow($this->requireId($params));
        return ApiResponse::success(['skill' => $this->portfolio->serializeAdminSkill($row)], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validateSkill(JsonInput::object($request));
        $errors = [];
        if ($this->skills->existsSlug($data['slug'])) {
            $errors['slug'] = 'This slug is already in use.';
        }
        if ($this->skills->findCategory($data['category_id']) === null) {
            $errors['categoryId'] = 'Selected skill category does not exist.';
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        $now = gmdate('Y-m-d H:i:s');
        $id = $this->skills->create([
            'name' => $data['name'],
            'slug' => $data['slug'],
            'category_id' => $data['category_id'],
            'icon' => $data['icon'],
            'display_order' => $data['display_order'],
            'featured' => $data['featured'] ? 1 : 0,
            'is_active' => $data['is_active'] ? 1 : 0,
            'is_imported' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
        $row = $this->requireRow($id);
        return ApiResponse::success(['skill' => $this->portfolio->serializeAdminSkill($row)], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $data = $this->validator->validateSkill(JsonInput::object($request));
        $errors = [];
        if ($this->skills->existsSlug($data['slug'], $id)) {
            $errors['slug'] = 'This slug is already in use.';
        }
        if ($this->skills->findCategory($data['category_id']) === null) {
            $errors['categoryId'] = 'Selected skill category does not exist.';
        }
        if ($errors !== []) {
            throw new ValidationException($errors);
        }
        $this->skills->update($id, [
            'name' => $data['name'],
            'slug' => $data['slug'],
            'category_id' => $data['category_id'],
            'icon' => $data['icon'],
            'display_order' => $data['display_order'],
            'featured' => $data['featured'] ? 1 : 0,
            'is_active' => $data['is_active'] ? 1 : 0,
            'updated_at' => gmdate('Y-m-d H:i:s'),
        ]);
        $row = $this->requireRow($id);
        return ApiResponse::success(['skill' => $this->portfolio->serializeAdminSkill($row)], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $this->skills->delete($id);
        return ApiResponse::success(['deleted' => true], $requestId);
    }

    /**
     * @return array<string, mixed>
     */
    private function requireRow(int $id): array
    {
        $row = $this->skills->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested skill was not found.');
        }
        return $row;
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): int
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || preg_match('/^[1-9][0-9]*$/', $raw) !== 1) {
            throw new HttpException(404, 'not_found', 'The requested skill was not found.');
        }
        return (int) $raw;
    }
}
