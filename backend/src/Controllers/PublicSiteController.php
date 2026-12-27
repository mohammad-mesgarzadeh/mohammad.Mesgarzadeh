<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\ProfileService;
use App\Services\SettingsService;
use App\Support\ApiResponse;
use App\Support\Locale;

final class PublicSiteController
{
    public function __construct(
        private readonly ProfileService $profile,
        private readonly SettingsService $settings,
    ) {
    }

    public function profile(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success([
            'locale' => $locale,
            'profile' => $this->profile->publicProfile($locale),
        ], $requestId);
    }

    public function settings(Request $request, string $requestId): Response
    {
        $locale = Locale::resolve($request);
        return ApiResponse::success(
            ['locale' => $locale] + $this->settings->publicSettings($locale),
            $requestId,
        );
    }
}
