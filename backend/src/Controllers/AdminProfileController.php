<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Services\ProfileService;
use App\Support\ApiResponse;
use App\Support\JsonInput;

final class AdminProfileController
{
    public function __construct(private readonly ProfileService $profile)
    {
    }

    public function show(Request $request, string $requestId): Response
    {
        return ApiResponse::success(['profile' => $this->profile->adminProfile()], $requestId);
    }

    public function update(Request $request, string $requestId): Response
    {
        $profile = $this->profile->updateProfile(JsonInput::object($request));
        return ApiResponse::success(['profile' => $profile], $requestId);
    }
}
