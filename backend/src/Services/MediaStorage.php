<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use RuntimeException;

final class MediaStorage
{
    private const TOKEN_PATTERN = '/^[a-f0-9]{32}$/';
    public const VARIANTS = ['thumb', 'medium', 'large'];
    public const PRIVATE_ORIGINAL = 'original';

    private readonly string $baseDirectory;

    public function __construct(Config $config)
    {
        $configured = (string) $config->get('MEDIA_STORAGE_PATH', 'storage/media');
        $this->baseDirectory = rtrim($config->path($configured), '/\\');
    }

    public function baseDirectory(): string
    {
        return $this->baseDirectory;
    }

    /**
     * @return list<string>
     */
    public function filesFor(string $token): array
    {
        $directory = $this->directoryFor($token);
        if (!is_dir($directory)) {
            return [];
        }
        $entries = scandir($directory);
        if ($entries === false) {
            return [];
        }
        return array_values(array_filter($entries, static fn (string $entry): bool => $entry !== '.' && $entry !== '..'));
    }

    public function write(string $token, string $name, string $binary): int
    {
        if ($binary === '') {
            throw new RuntimeException('Cannot store an empty media file.');
        }
        $directory = $this->directoryFor($token);
        $this->ensureDirectory($directory);
        $path = $this->pathFor($token, $name);
        $temporary = tempnam($directory, '.media-');
        if ($temporary === false) {
            throw new RuntimeException('Unable to create a temporary media file.');
        }

        try {
            if (file_put_contents($temporary, $binary, LOCK_EX) === false) {
                throw new RuntimeException('Unable to write the media file.');
            }
            @chmod($temporary, 0640);
            if (!rename($temporary, $path)) {
                throw new RuntimeException('Unable to move the media file into storage.');
            }
        } finally {
            if (is_file($temporary)) {
                @unlink($temporary);
            }
        }

        return strlen($binary);
    }

    public function read(string $token, string $name): ?string
    {
        $path = $this->pathFor($token, $name);
        if (!is_file($path)) {
            return null;
        }
        $contents = file_get_contents($path);
        return $contents === false ? null : $contents;
    }

    public function exists(string $token, string $name): bool
    {
        return is_file($this->pathFor($token, $name));
    }

    public function deleteMedia(string $token): void
    {
        $directory = $this->directoryFor($token);
        if (!is_dir($directory)) {
            return;
        }
        foreach ($this->filesFor($token) as $entry) {
            $path = $directory . DIRECTORY_SEPARATOR . $entry;
            if (is_link($path) || is_file($path)) {
                @unlink($path);
            }
        }
        @rmdir($directory);
    }

    public function pathFor(string $token, string $name): string
    {
        $this->assertToken($token);
        $allowed = [self::PRIVATE_ORIGINAL, ...self::VARIANTS];
        if (!in_array($name, $allowed, true)) {
            throw new RuntimeException('Invalid media variant.');
        }

        return $this->directoryFor($token) . DIRECTORY_SEPARATOR . $name . '.webp';
    }

    private function directoryFor(string $token): string
    {
        $this->assertToken($token);
        return $this->baseDirectory . DIRECTORY_SEPARATOR . $token;
    }

    private function assertToken(string $token): void
    {
        if (preg_match(self::TOKEN_PATTERN, $token) !== 1) {
            throw new RuntimeException('Invalid media storage token.');
        }
    }

    private function ensureDirectory(string $directory): void
    {
        if (is_dir($directory)) {
            return;
        }
        if (!@mkdir($directory, 0770, true) && !is_dir($directory)) {
            throw new RuntimeException('Unable to create the media storage directory.');
        }
        @chmod($directory, 0770);
    }
}
