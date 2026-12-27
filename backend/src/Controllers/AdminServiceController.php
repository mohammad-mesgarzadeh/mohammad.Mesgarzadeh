<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\ServiceRepository;
use App\Services\PortfolioService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\PortfolioQueryValidator;
use App\Validators\ServiceValidator;

final class AdminServiceController
{
    public function __construct(
        private readonly ServiceRepository $services,
        private readonly PortfolioService $portfolio,
        private readonly ServiceValidator $validator,
        private readonly PortfolioQueryValidator $queryValidator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->queryValidator->validateServices($request->query());
        $result = $this->services->paginateAdmin($filters);
        return ApiResponse::success([
            'services' => array_map(fn (array $row): array => $this->portfolio->serializeAdminService($row), $result['items']),
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $row = $this->requireRow($this->requireId($params));
        return ApiResponse::success(['service' => $this->portfolio->serializeAdminService($row)], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validate(JsonInput::object($request), true);
        if ($this->services->exists($data['id'])) {
            throw new ValidationException(['id' => 'This service ID is already in use.']);
        }
        $now = gmdate('Y-m-d H:i:s');
        $this->services->create($this->buildRow($data, $now));
        $row = $this->requireRow($data['id']);
        return ApiResponse::success(['service' => $this->portfolio->serializeAdminService($row)], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $data = $this->validator->validate(JsonInput::object($request), false);
        $data['id'] = $id;
        $this->services->update($id, $this->buildRow($data, gmdate('Y-m-d H:i:s')));
        $row = $this->requireRow($id);
        return ApiResponse::success(['service' => $this->portfolio->serializeAdminService($row)], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function status(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $payload = JsonInput::object($request);
        $raw = $payload['isActive'] ?? $payload['active'] ?? null;
        if (!is_bool($raw) && $raw !== 1 && $raw !== 0 && $raw !== '1' && $raw !== '0') {
            throw new ValidationException(['isActive' => 'Active status must be true or false.']);
        }
        $active = (bool) $raw;
        $usage = $this->services->contactUsageCount($id);
        $this->services->updateActive($id, $active);
        $row = $this->requireRow($id);
        $serialized = $this->portfolio->serializeAdminService($row);
        if (!$active && $usage > 0) {
            $serialized['warning'] = 'This service is referenced by ' . $usage . ' contact message(s); historical inquiries remain intact.';
        }
        return ApiResponse::success(['service' => $serialized], $requestId);
    }

    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function buildRow(array $data, string $now): array
    {
        return [
            'id' => $data['id'],
            'number' => $data['number'],
            'title' => $data['title'],
            'summary' => $data['summary'],
            'detailed_description' => $data['detailed_description'],
            'icon' => $data['icon'],
            'deliverables_json' => json_encode($data['deliverables'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'related_json' => json_encode($data['related_project_slugs'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'display_order' => $data['display_order'],
            'is_active' => $data['is_active'] ? 1 : 0,
            'is_imported' => 0,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function requireRow(string $id): array
    {
        $row = $this->services->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested service was not found.');
        }
        return $row;
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): string
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || $raw === '') {
            throw new HttpException(404, 'not_found', 'The requested service was not found.');
        }
        return $raw;
    }
}
