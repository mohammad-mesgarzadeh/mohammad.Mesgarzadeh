<?php

declare(strict_types=1);

namespace App\Support;

use App\Core\Response;

final class ApiResponse
{
    /**
     * @param array<string, string> $headers
     */
    public static function success(mixed $data, string $requestId, int $status = 200, array $headers = []): Response
    {
        return Response::json($status, [
            'success' => true,
            'data' => $data,
            'meta' => ['requestId' => $requestId],
        ], ['X-Request-Id' => $requestId] + $headers);
    }

    /**
     * @param array<string, string> $fields
     * @param array<string, string> $headers
     */
    public static function error(
        string $code,
        string $message,
        string $requestId,
        int $status,
        array $fields = [],
        array $headers = [],
    ): Response {
        $error = ['code' => $code, 'message' => $message];
        if ($fields !== []) {
            $error['fields'] = $fields;
        }

        return Response::json($status, [
            'success' => false,
            'error' => $error,
            'meta' => ['requestId' => $requestId],
        ], ['X-Request-Id' => $requestId] + $headers);
    }
}
