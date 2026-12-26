<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\MediaService;
use App\Support\ApiResponse;
use App\Support\JsonInput;
use App\Support\Pagination;
use App\Validators\MediaMetadataValidator;
use App\Validators\MediaQueryValidator;

final class AdminMediaController
{
    public function __construct(
        private readonly MediaService $media,
        private readonly MediaQueryValidator $queryValidator,
        private readonly MediaMetadataValidator $metadataValidator,
    ) {
    }

    public function index(Request $request, string $requestId): Response
    {
        $filters = $this->queryValidator->validate($request->query());
        $result = $this->media->listMedia($filters);

        return ApiResponse::success([
            'media' => $result['media'],
            'pagination' => Pagination::meta($filters['page'], $filters['perPage'], $result['total']),
        ], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $item = $this->media->getMedia($id);
        if ($item === null) {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }
        return ApiResponse::success(['media' => $item], $requestId);
    }

    public function store(Request $request, string $requestId): Response
    {
        $files = $this->extractUploadedFiles($request->files());
        $created = $this->media->uploadFiles($files);

        return ApiResponse::success(['media' => $created], $requestId, 201);
    }

    /**
     * @param array<string, string> $params
     */
    public function update(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $payload = JsonInput::object($request);
        $media = $this->media->updateMetadata($id, $payload, $this->metadataValidator);

        return ApiResponse::success(['media' => $media], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function destroy(Request $request, string $requestId, array $params = []): Response
    {
        $id = $this->requireId($params);
        $this->media->deleteMedia($id);

        return ApiResponse::success(['deleted' => true], $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    private function requireId(array $params): int
    {
        $raw = $params['id'] ?? '';
        if (!is_string($raw) || preg_match('/^[1-9][0-9]*$/', $raw) !== 1) {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }
        return (int) $raw;
    }

    /**
     * @param array<string, mixed> $raw
     * @return list<array{name: string, tmp_name: string, error: int, size: int, type?: string}>
     */
    private function extractUploadedFiles(array $raw): array
    {
        $entries = [];
        foreach (['files', 'file'] as $field) {
            if (!array_key_exists($field, $raw)) {
                continue;
            }
            foreach ($this->normalizeEntry($raw[$field]) as $entry) {
                $entries[] = [
                    'name' => (string) ($entry['name'] ?? ''),
                    'tmp_name' => (string) ($entry['tmp_name'] ?? ''),
                    'error' => (int) ($entry['error'] ?? UPLOAD_ERR_NO_FILE),
                    'size' => (int) ($entry['size'] ?? 0),
                    'type' => (string) ($entry['type'] ?? ''),
                ];
            }
        }
        return $entries;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function normalizeEntry(mixed $entry): array
    {
        if (!is_array($entry)) {
            return [];
        }
        if (array_key_exists('tmp_name', $entry)) {
            if (!is_array($entry['tmp_name'])) {
                return [$entry];
            }
            $normalized = [];
            $count = count($entry['tmp_name']);
            for ($index = 0; $index < $count; $index++) {
                $normalized[] = [
                    'name' => $entry['name'][$index] ?? '',
                    'tmp_name' => $entry['tmp_name'][$index] ?? '',
                    'error' => $entry['error'][$index] ?? UPLOAD_ERR_NO_FILE,
                    'size' => $entry['size'][$index] ?? 0,
                    'type' => $entry['type'][$index] ?? '',
                ];
            }
            return $normalized;
        }
        $normalized = [];
        foreach ($entry as $item) {
            foreach ($this->normalizeEntry($item) as $file) {
                $normalized[] = $file;
            }
        }
        return $normalized;
    }
}
