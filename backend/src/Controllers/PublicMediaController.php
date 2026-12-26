<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\HttpException;
use App\Core\Request;
use App\Core\Response;
use App\Services\MediaStorage;
use App\Validators\MediaQueryValidator;
use App\Repositories\MediaRepository;

final class PublicMediaController
{
    private const TOKEN_PATTERN = '/^[a-f0-9]{32}$/';

    public function __construct(
        private readonly MediaRepository $media,
        private readonly MediaStorage $storage,
    ) {
    }

    /**
     * @param array<string, string> $params
     */
    public function show(Request $request, string $requestId, array $params = []): Response
    {
        $token = $params['token'] ?? '';
        $variant = $params['variant'] ?? '';
        if (preg_match(self::TOKEN_PATTERN, $token) !== 1 || !in_array($variant, MediaStorage::VARIANTS, true)) {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }

        $row = $this->media->findByToken($token);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }

        $binary = $this->storage->read($token, $variant);
        if ($binary === null || $binary === '') {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }

        return new Response(200, [
            'Content-Type' => 'image/webp',
            'Content-Length' => (string) strlen($binary),
            'Content-Disposition' => 'inline; filename="' . $token . '-' . $variant . '.webp"',
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
            'X-Request-Id' => $requestId,
        ], $binary);
    }
}
