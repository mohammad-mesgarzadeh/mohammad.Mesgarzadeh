<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\MediaRepository;
use RuntimeException;

final class StaticMediaExporter
{
    public function __construct(
        private readonly MediaRepository $media,
        private readonly MediaStorage $storage,
    ) {
    }

    /**
     * @param list<string> $tokens
     * @return list<array<string, mixed>>
     */
    public function export(array $tokens, ?string $mediaDirectory): array
    {
        $tokens = array_values(array_unique(array_filter($tokens, static fn (string $token): bool => preg_match('/^[a-f0-9]{32}$/', $token) === 1)));
        sort($tokens);

        $prepared = [];
        $metadata = [];
        foreach ($tokens as $token) {
            $row = $this->media->findByToken($token);
            if ($row === null) {
                throw new RuntimeException('A referenced media asset is missing from the library.');
            }
            $files = [];
            $variants = [];
            $decoded = is_string($row['variants_json']) ? json_decode((string) $row['variants_json'], true) : $row['variants_json'];
            $decoded = is_array($decoded) ? $decoded : [];
            foreach (MediaStorage::VARIANTS as $variant) {
                $binary = $this->storage->read($token, $variant);
                if ($binary === null || $binary === '') {
                    throw new RuntimeException('A referenced media variant is missing from storage.');
                }
                $files[$variant] = $binary;
                $meta = isset($decoded[$variant]) && is_array($decoded[$variant]) ? $decoded[$variant] : [];
                $variants[$variant] = [
                    'url' => 'media/' . $token . '/' . $variant . '.webp',
                    'width' => (int) ($meta['width'] ?? $row['width']),
                    'height' => (int) ($meta['height'] ?? $row['height']),
                    'bytes' => strlen($binary),
                ];
            }

            $prepared[$token] = $files;
            $metadata[] = [
                'token' => $token,
                'width' => (int) $row['width'],
                'height' => (int) $row['height'],
                'altText' => $row['alt_text'] === null ? null : (string) $row['alt_text'],
                'caption' => $row['caption'] === null ? null : (string) $row['caption'],
                'variants' => $variants,
            ];
        }

        if ($mediaDirectory !== null) {
            $this->writeDirectory($prepared, $mediaDirectory);
        }

        return $metadata;
    }

    /**
     * @param array<string, array<string, string>> $prepared
     */
    private function writeDirectory(array $prepared, string $mediaDirectory): void
    {
        $target = rtrim($mediaDirectory, '/\\');
        $parent = dirname($target);
        if (!is_dir($parent) && !@mkdir($parent, 0775, true) && !is_dir($parent)) {
            throw new RuntimeException('Unable to create the static media export directory.');
        }

        $staging = $target . '.tmp-' . bin2hex(random_bytes(6));
        if (!@mkdir($staging, 0775, true) && !is_dir($staging)) {
            throw new RuntimeException('Unable to create the temporary media export directory.');
        }

        try {
            foreach ($prepared as $token => $files) {
                $tokenDirectory = $staging . DIRECTORY_SEPARATOR . $token;
                if (!@mkdir($tokenDirectory, 0775, true) && !is_dir($tokenDirectory)) {
                    throw new RuntimeException('Unable to create a static media token directory.');
                }
                foreach ($files as $variant => $binary) {
                    $destination = $tokenDirectory . DIRECTORY_SEPARATOR . $variant . '.webp';
                    if (file_put_contents($destination, $binary, LOCK_EX) === false) {
                        throw new RuntimeException('Unable to write a static media variant.');
                    }
                    @chmod($destination, 0644);
                }
            }

            $backup = null;
            if (is_dir($target)) {
                $backup = $target . '.old-' . bin2hex(random_bytes(6));
                if (!@rename($target, $backup)) {
                    throw new RuntimeException('Unable to replace the previous static media directory.');
                }
            }
            if (!@rename($staging, $target)) {
                if (is_string($backup) && is_dir($backup)) {
                    @rename($backup, $target);
                }
                throw new RuntimeException('Unable to move the static media export into place.');
            }
            if (is_string($backup) && is_dir($backup)) {
                $this->deleteDirectory($backup);
            }
        } catch (\Throwable $exception) {
            if (is_dir($staging)) {
                $this->deleteDirectory($staging);
            }
            throw $exception;
        }
    }

    private function deleteDirectory(string $directory): void
    {
        if (!is_dir($directory)) {
            return;
        }
        $entries = scandir($directory);
        if ($entries !== false) {
            foreach ($entries as $entry) {
                if ($entry === '.' || $entry === '..') {
                    continue;
                }
                $path = $directory . DIRECTORY_SEPARATOR . $entry;
                if (is_dir($path) && !is_link($path)) {
                    $this->deleteDirectory($path);
                } else {
                    @unlink($path);
                }
            }
        }
        @rmdir($directory);
    }
}
