<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Core\SessionManager;
use App\Services\AdminAuthService;
use App\Support\ApiResponse;

final class AuthController
{
    public function __construct(
        private readonly AdminAuthService $auth,
        private readonly SessionManager $session,
    ) {
    }

    public function csrf(Request $request, string $requestId): Response
    {
        return ApiResponse::success([
            'csrfToken' => $this->auth->csrfToken(),
        ], $requestId);
    }

    public function login(Request $request, string $requestId): Response
    {
        $payload = $this->jsonObject($request);
        $errors = [];

        $email = $payload['email'] ?? null;
        $password = $payload['password'] ?? null;

        if (!is_string($email) || trim($email) === '') {
            $errors['email'] = 'Please enter your email address.';
        } elseif (strlen(trim($email)) > 254 || filter_var(trim($email), FILTER_VALIDATE_EMAIL) === false) {
            $errors['email'] = 'Please enter a valid email address.';
        }

        if (!is_string($password) || $password === '') {
            $errors['password'] = 'Please enter your password.';
        } elseif (strlen($password) > 1024) {
            $errors['password'] = 'Password is too long.';
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        $result = $this->auth->login((string) $email, (string) $password, $request->clientIp(), $requestId);

        return ApiResponse::success([
            'admin' => $result['admin'],
            'csrfToken' => $result['csrfToken'],
        ], $requestId);
    }

    public function logout(Request $request, string $requestId): Response
    {
        $this->auth->logout();

        return ApiResponse::success(['loggedOut' => true], $requestId);
    }

    public function me(Request $request, string $requestId): Response
    {
        $admin = $this->auth->currentAdmin();
        if ($admin === null) {
            throw new HttpException(401, 'unauthenticated', 'Authentication is required.');
        }

        return ApiResponse::success(['admin' => $admin], $requestId);
    }

    /**
     * @return array<string, mixed>
     */
    private function jsonObject(Request $request): array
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
            $decoded = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new HttpException(400, 'invalid_json', 'The request body must contain valid JSON.');
        }

        if (!is_array($decoded) || array_is_list($decoded)) {
            throw new HttpException(400, 'invalid_payload', 'The JSON body must be an object.');
        }

        return $decoded;
    }
}
