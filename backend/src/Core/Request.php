<?php

declare(strict_types=1);

namespace App\Core;

final class Request
{
    /**
     * @param array<string, string> $headers
     * @param array<string, mixed> $query
     */
    /**
     * @param array<string, mixed> $files
     */
    private function __construct(
        private readonly string $method,
        private readonly string $path,
        private readonly array $headers,
        private readonly array $query,
        private readonly string $body,
        private readonly string $clientIp,
        private readonly bool $bodyTooLarge = false,
        private readonly array $files = [],
    ) {
    }

    public static function fromGlobals(int $maxBodyBytes = 65536): self
    {
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $uri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
        $path = parse_url($uri, PHP_URL_PATH);
        $path = is_string($path) && $path !== '' ? $path : '/';
        if ($path !== '/') {
            $path = rtrim($path, '/');
        }

        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (!is_string($key) || !is_string($value)) {
                continue;
            }
            if (str_starts_with($key, 'HTTP_')) {
                $headers[strtolower(str_replace('_', '-', substr($key, 5)))] = $value;
            } elseif ($key === 'CONTENT_TYPE') {
                $headers['content-type'] = $value;
            } elseif ($key === 'CONTENT_LENGTH') {
                $headers['content-length'] = $value;
            }
        }

        $bodyTooLarge = false;
        $contentLength = $headers['content-length'] ?? null;
        if ($contentLength !== null && ctype_digit($contentLength) && (int) $contentLength > $maxBodyBytes) {
            $bodyTooLarge = true;
        }

        $body = '';
        $contentType = strtolower((string) ($headers['content-type'] ?? ''));
        $isMultipart = str_starts_with($contentType, 'multipart/form-data');
        if (!$bodyTooLarge && !$isMultipart && in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
            $stream = fopen('php://input', 'rb');
            if ($stream !== false) {
                $contents = stream_get_contents($stream, $maxBodyBytes + 1);
                fclose($stream);
                if ($contents !== false) {
                    $body = $contents;
                }
                if (strlen($body) > $maxBodyBytes) {
                    $bodyTooLarge = true;
                    $body = '';
                }
            }
        }

        return new self(
            $method,
            $path,
            $headers,
            $_GET,
            $body,
            isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : 'unknown',
            $bodyTooLarge,
            isset($_FILES) && is_array($_FILES) ? $_FILES : [],
        );
    }

    /**
     * @param array<string, string> $headers
     * @param array<string, mixed> $query
     * @param array<string, mixed> $files
     */
    public static function create(
        string $method,
        string $path,
        array $headers = [],
        array $query = [],
        string $body = '',
        string $clientIp = '127.0.0.1',
        array $files = [],
    ): self {
        $normalizedHeaders = [];
        foreach ($headers as $name => $value) {
            $normalizedHeaders[strtolower($name)] = $value;
        }

        $normalizedPath = $path === '/' ? '/' : rtrim($path, '/');

        return new self(strtoupper($method), $normalizedPath, $normalizedHeaders, $query, $body, $clientIp, false, $files);
    }

    public function method(): string
    {
        return $this->method;
    }

    public function path(): string
    {
        return $this->path;
    }

    public function body(): string
    {
        return $this->body;
    }

    public function isBodyTooLarge(): bool
    {
        return $this->bodyTooLarge;
    }

    /**
     * @return array<string, mixed>
     */
    public function query(): array
    {
        return $this->query;
    }

    public function header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }

    public function clientIp(): string
    {
        return $this->clientIp;
    }

    /**
     * @return array<string, mixed>
     */
    public function files(): array
    {
        return $this->files;
    }

    public function origin(): ?string
    {
        return $this->header('origin');
    }
}
