<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Repositories\ContactRepository;
use App\Support\ApiResponse;
use App\Validators\MessageQueryValidator;

final class AdminMessageController
{
    private const ALLOWED_STATUSES = ['new', 'read', 'archived'];

    public function __construct(
        private readonly ContactRepository $repository,
        private readonly MessageQueryValidator $validator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $query = $this->validator->validate($request->query());
        $result = $this->repository->paginate($query['status'], $query['search'], $query['page'], $query['perPage']);
        $total = $result['total'];
        $perPage = $query['perPage'];
        $totalPages = $total > 0 ? (int) ceil($total / $perPage) : 1;

        return ApiResponse::success([
            'messages' => array_map(fn (array $row): array => $this->summary($row), $result['items']),
            'pagination' => [
                'page' => $query['page'],
                'perPage' => $perPage,
                'total' => $total,
                'totalPages' => $totalPages,
                'hasNextPage' => $query['page'] < $totalPages,
                'hasPreviousPage' => $query['page'] > 1,
            ],
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $message = $this->findMessage($params);
        if ($message === null) {
            throw new HttpException(404, 'not_found', 'The requested message was not found.');
        }

        return ApiResponse::success(['message' => $this->detail($message)], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function updateStatus(Request $request, string $requestId, array $params = []): Response
    {
        $message = $this->findMessage($params);
        if ($message === null) {
            throw new HttpException(404, 'not_found', 'The requested message was not found.');
        }

        $payload = $this->decodeJsonObject($request);
        $status = $payload['status'] ?? null;
        if (!is_string($status) || !in_array($status, self::ALLOWED_STATUSES, true)) {
            throw new ValidationException(['status' => 'Status must be one of: new, read, archived.']);
        }

        $this->repository->updateStatus((int) $message['id'], $status);
        $updated = $this->repository->findById((int) $message['id']);
        if ($updated === null) {
            throw new HttpException(404, 'not_found', 'The requested message was not found.');
        }

        return ApiResponse::success(['message' => $this->detail($updated)], $requestId);
    }

    /**
     * @param array<string, string> $params
     * @return array<string, mixed>|null
     */
    private function findMessage(array $params): ?array
    {
        $rawId = $params['id'] ?? '';
        if (!is_string($rawId) || preg_match('/^[1-9][0-9]*$/', $rawId) !== 1) {
            return null;
        }

        return $this->repository->findById((int) $rawId);
    }

    /**
     * @return array<string, mixed>
     */
    private function decodeJsonObject(Request $request): array
    {
        $contentType = $request->header('content-type') ?? '';
        $mediaType = strtolower(trim(explode(';', $contentType)[0] ?? ''));
        if ($mediaType !== 'application/json') {
            throw new HttpException(400, 'invalid_content_type', 'Requests must use application/json.');
        }

        $body = $request->body();
        if (trim($body) === '') {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }

        try {
            $decoded = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }

        if (!is_array($decoded) || array_is_list($decoded)) {
            throw new HttpException(400, 'invalid_payload', 'The JSON body must be an object.');
        }

        return $decoded;
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function summary(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'email' => (string) $row['email'],
            'subject' => (string) $row['subject'],
            'service' => (string) $row['service'],
            'status' => (string) $row['status'],
            'createdAt' => (string) $row['created_at'],
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function detail(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'email' => (string) $row['email'],
            'subject' => (string) $row['subject'],
            'service' => (string) $row['service'],
            'budget' => $row['budget'] === null ? null : (string) $row['budget'],
            'message' => (string) $row['message'],
            'status' => (string) $row['status'],
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }
}
