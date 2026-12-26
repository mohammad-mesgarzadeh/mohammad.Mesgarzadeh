<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
use App\Support\ApiResponse;
use App\Support\Logger;

final class HealthController
{
    public function __construct(
        private readonly Database $database,
        private readonly Logger $logger,
    ) {
    }

    public function handle(Request $request, string $requestId): Response
    {
        if (!$this->database->ping()) {
            $this->logger->error('Health check failed: database unavailable', ['requestId' => $requestId]);
            return ApiResponse::error(
                'service_unavailable',
                'The service is temporarily unavailable.',
                $requestId,
                503,
            );
        }

        return ApiResponse::success([
            'status' => 'ok',
            'database' => 'ok',
            'time' => gmdate('c'),
        ], $requestId);
    }
}
