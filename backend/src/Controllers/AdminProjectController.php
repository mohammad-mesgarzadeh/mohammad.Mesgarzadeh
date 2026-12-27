<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\ProjectRepository;
use App\Services\PortfolioService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\PortfolioQueryValidator;
use App\Validators\ProjectValidator;

final class AdminProjectController
{
    public function __construct(
        private readonly ProjectRepository $projects,
        private readonly PortfolioService $portfolio,
        private readonly ProjectValidator $validator,
        private readonly PortfolioQueryValidator $queryValidator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->queryValidator->validateProjects($request->query());
        $result = $this->projects->paginateAdmin($filters);
        return ApiResponse::success([
            'projects' => array_map(fn (array $row): array => $this->portfolio->serializeAdminProject($row), $result['items']),
            'categories' => $this->portfolio->projectCategories(),
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $row = $this->projects->findById($this->requireId($params));
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        return ApiResponse::success(['project' => $this->portfolio->serializeAdminProject($row)], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validate(JsonInput::object($request));
        $errors = [];
        if ($this->projects->existsSlug($data['slug'])) {
            $errors['slug'] = 'This slug is already in use.';
        }
        if ($this->projects->findCategory($data['category_id']) === null) {
            $errors['categoryId'] = 'Selected category does not exist.';
        }
        if ($errors !== []) {
            throw new \App\Core\Exceptions\ValidationException($errors);
        }
        $now = gmdate('Y-m-d H:i:s');
        $id = $this->projects->create($this->buildRow($data, $now));
        $row = $this->projects->findById($id);
        return ApiResponse::success(['project' => $this->portfolio->serializeAdminProject($row ?? [])], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->projects->findById($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        $data = $this->validator->validate(JsonInput::object($request));
        $errors = [];
        if ($this->projects->existsSlug($data['slug'], $id)) {
            $errors['slug'] = 'This slug is already in use.';
        }
        if ($this->projects->findCategory($data['category_id']) === null) {
            $errors['categoryId'] = 'Selected category does not exist.';
        }
        if ($errors !== []) {
            throw new \App\Core\Exceptions\ValidationException($errors);
        }
        $now = gmdate('Y-m-d H:i:s');
        $this->projects->update($id, $this->buildRow($data, $now));
        $row = $this->projects->findById($id);
        return ApiResponse::success(['project' => $this->portfolio->serializeAdminProject($row ?? [])], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function status(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        if ($this->projects->findById($id) === null) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        $payload = JsonInput::object($request);
        $status = $payload['status'] ?? null;
        if (!is_string($status) || !in_array($status, ProjectValidator::STATUSES, true)) {
            throw new \App\Core\Exceptions\ValidationException(['status' => 'Status must be draft, published, or archived.']);
        }
        $this->projects->updateStatus($id, $status);
        $row = $this->projects->findById($id);
        return ApiResponse::success(['project' => $this->portfolio->serializeAdminProject($row ?? [])], $requestId);
    }

    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function buildRow(array $data, string $now): array
    {
        return [
            'title' => $data['title'],
            'slug' => $data['slug'],
            'short_description' => $data['short_description'],
            'description' => $data['description'],
            'category_id' => $data['category_id'],
            'features_json' => json_encode($data['features'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'technologies_json' => json_encode($data['technologies'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'github_url' => $data['github_url'],
            'live_url' => $data['live_url'],
            'cover_image_url' => $data['cover_image_url'],
            'image_alt' => $data['image_alt'],
            'image_width' => $data['image_width'],
            'image_height' => $data['image_height'],
            'accent' => $data['accent'],
            'featured' => $data['featured'] ? 1 : 0,
            'status' => $data['status'],
            'display_order' => $data['display_order'],
            'meta_title' => $data['meta_title'],
            'meta_description' => $data['meta_description'],
            'is_imported' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): int
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || preg_match('/^[1-9][0-9]*$/', $raw) !== 1) {
            throw new HttpException(404, 'not_found', 'The requested project was not found.');
        }
        return (int) $raw;
    }
}
