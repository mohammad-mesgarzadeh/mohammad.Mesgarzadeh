<?php

declare(strict_types=1);

namespace App\Support;

use App\Core\HttpException;
use App\Core\Request;

final class JsonInput
{
    /**
     * @return array<string, mixed>
     */
    public static function object(Request $request): array
    {
        $contentType = $request->header('content-type') ?? '';
        $mediaType = strtolower(trim(explode(';', $contentType)[0] ?? ''));
        if ($mediaType !== 'application/json') {
            throw new HttpException(400, 'invalid_content_type', 'Requests must use application/json.');
        }

        $body = $request->body();
        if (trim($body) === '') {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }

        try {
            $decoded = json_decode($body, true, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }

        if (!is_array($decoded) || array_is_list($decoded)) {
            throw new HttpException(400, 'invalid_payload', 'The JSON body must be an object.');
        }

        return $decoded;
    }
}
