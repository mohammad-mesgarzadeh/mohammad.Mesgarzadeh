<?php

declare(strict_types=1);

namespace App\Core;

use App\Support\ApiResponse;
use App\Support\Logger;
use App\Support\Translator;
use Throwable;

final class ExceptionHandler
{
    public function __construct(private readonly Logger $logger)
    {
    }

    public function handle(Throwable $exception, string $requestId, string $locale = 'en'): Response
    {
        if ($exception instanceof HttpException) {
            return ApiResponse::error(
                $exception->errorCode(),
                Translator::translate($exception->getMessage(), $locale),
                $requestId,
                $exception->status(),
                Translator::translateFields($exception->fields(), $locale),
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
            Translator::translate(
                'Something went wrong while processing your request. Please try again later.',
                $locale,
            ),
            $requestId,
            500,
        );
    }
}
