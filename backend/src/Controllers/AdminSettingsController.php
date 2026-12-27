<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\SettingsService;
use App\Support\ApiResponse;
use App\Support\JsonInput;

final class AdminSettingsController
{
    public function __construct(private readonly SettingsService $settings)
    {
    }

    public function show(Request $request, string $requestId): Response
    {
        return ApiResponse::success($this->settings->adminSettings(), $requestId);
    }

    public function update(Request $request, string $requestId): Response
    {
        return ApiResponse::success($this->settings->updateIdentity(JsonInput::object($request)), $requestId);
    }

    public function showSeo(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['seo' => $this->settings->adminSeo()], $requestId);
    }

    public function updateSeo(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['seo' => $this->settings->updateSeo(JsonInput::object($request))], $requestId);
    }
}
