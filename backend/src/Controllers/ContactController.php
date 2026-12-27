<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\ContactService;
use App\Support\ApiResponse;
use App\Support\Locale;
use App\Support\Translator;

final class ContactController
{
    public function __construct(private readonly ContactService $service)
    {
    }

    public function handle(Request $request, string $requestId): Response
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
            $decoded = json_decode($body, false, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }
        if (!$decoded instanceof \stdClass) {
            throw new HttpException(400, 'invalid_payload', 'The JSON body must be an object.');
        }

        $payload = json_decode($body, true, 32);
        if (!is_array($payload)) {
            throw new HttpException(400, 'invalid_payload', 'The JSON body must be an object.');
        }

        $result = $this->service->submit($payload, $requestId);
        $message = Translator::translate('Thanks — your inquiry has been received.', Locale::resolve($request));
        $data = [
            'status' => 'received',
            'message' => $message,
        ];
        if ($result->stored) {
            $data['inquiry'] = [
                'id' => $result->id,
                'status' => 'new',
            ];
        }

        return ApiResponse::success($data, $requestId, 201);
    }
}
