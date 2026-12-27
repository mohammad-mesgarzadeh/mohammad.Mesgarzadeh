<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\ProfileService;
use App\Services\SettingsService;
use App\Support\ApiResponse;

final class PublicSiteController
{
    public function __construct(
        private readonly ProfileService $profile,
        private readonly SettingsService $settings,
    ) {
    }

    public function profile(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['profile' => $this->profile->publicProfile()], $requestId);
    }

    public function settings(Request $request, string $requestId): Response
    {
        return ApiResponse::success($this->settings->publicSettings(), $requestId);
    }
}
