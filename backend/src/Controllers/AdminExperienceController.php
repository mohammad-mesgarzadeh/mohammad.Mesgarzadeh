<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\ExperienceRepository;
use App\Services\PortfolioService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\ExperienceValidator;
use App\Validators\PortfolioQueryValidator;

final class AdminExperienceController
{
    public function __construct(
        private readonly ExperienceRepository $experiences,
        private readonly PortfolioService $portfolio,
        private readonly ExperienceValidator $validator,
        private readonly PortfolioQueryValidator $queryValidator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->queryValidator->validateExperiences($request->query());
        $result = $this->experiences->paginateAdmin($filters);
        return ApiResponse::success([
            'experiences' => array_map(fn (array $row): array => $this->portfolio->serializeAdminExperience($row), $result['items']),
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $row = $this->requireRow($this->requireId($params));
        return ApiResponse::success(['experience' => $this->portfolio->serializeAdminExperience($row)], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $data = $this->validator->validate(JsonInput::object($request));
        $now = gmdate('Y-m-d H:i:s');
        $id = $this->experiences->create($this->buildRow($data, $now));
        $row = $this->requireRow($id);
        return ApiResponse::success(['experience' => $this->portfolio->serializeAdminExperience($row)], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $data = $this->validator->validate(JsonInput::object($request));
        $this->experiences->update($id, $this->buildRow($data, gmdate('Y-m-d H:i:s')));
        $row = $this->requireRow($id);
        return ApiResponse::success(['experience' => $this->portfolio->serializeAdminExperience($row)], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function status(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $payload = JsonInput::object($request);
        $status = $payload['status'] ?? null;
        if (!is_string($status) || !in_array($status, ExperienceValidator::STATUSES, true)) {
            throw new ValidationException(['status' => 'Status must be draft, published, or archived.']);
        }
        $this->experiences->updateStatus($id, $status);
        $row = $this->requireRow($id);
        return ApiResponse::success(['experience' => $this->portfolio->serializeAdminExperience($row)], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->requireRow($id);
        $this->experiences->delete($id);
        return ApiResponse::success(['deleted' => true], $requestId);
    }

    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function buildRow(array $data, string $now): array
    {
        return [
            'position_title' => $data['position_title'],
            'organization' => $data['organization'],
            'employment_type' => $data['employment_type'],
            'location' => $data['location'],
            'description' => $data['description'],
            'start_date' => $data['start_date'],
            'end_date' => $data['end_date'],
            'is_current' => $data['is_current'] ? 1 : 0,
            'technologies_json' => json_encode($data['technologies'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
            'display_order' => $data['display_order'],
            'status' => $data['status'],
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function requireRow(int $id): array
    {
        $row = $this->experiences->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested experience entry was not found.');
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
            throw new HttpException(404, 'not_found', 'The requested experience entry was not found.');
        }
        return (int) $raw;
    }
}
