<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\TranslationService;
use App\Support\ApiResponse;

final class AdminTranslationController
{
    public function __construct(private readonly TranslationService $translations)
    {
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $data = $this->translations->adminTranslations(
            (string) ($params['type'] ?? ''),
            (string) ($params['id'] ?? ''),
        );
        return ApiResponse::success($data, $requestId);
    }

    /**
     * @param array<string, string> $params
     */
    public function save(Request $request, string $requestId, array $params = []): Response
    {
        $payload = \App\Support\JsonInput::object($request);
        $data = $this->translations->save(
            (string) ($params['type'] ?? ''),
            (string) ($params['id'] ?? ''),
            $payload,
        );
        return ApiResponse::success($data, $requestId);
    }
}
