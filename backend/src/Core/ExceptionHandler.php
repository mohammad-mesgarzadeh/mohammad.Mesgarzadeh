<?php

declare(strict_types=1);

namespace App\Core;

use App\Support\ApiResponse;
use App\Support\Logger;
use Throwable;

final class ExceptionHandler
{
    public function __construct(private readonly Logger $logger)
    {
    }

    public function handle(Throwable $exception, string $requestId): Response
    {
        if ($exception instanceof HttpException) {
            return ApiResponse::error(
                $exception->errorCode(),
                $exception->getMessage(),
                $requestId,
                $exception->status(),
                $exception->fields(),
                $exception->headers(),
            );
        }

        $this->logger->error('Unhandled exception', [
            'requestId' => $requestId,
            'exception' => $exception::class,
            'message' => $exception->getMessage(),
            'file' => $exception->getFile(),
            'line' => $exception->getLine(),
        ]);

        return ApiResponse::error(
            'server_error',
            'Something went wrong while processing your request. Please try again later.',
            $requestId,
            500,
        );
    }
}
