<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use App\Core\Exceptions\ValidationException;
use App\Core\HttpException;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\ProjectRepository;
use App\Repositories\SkillRepository;
use PDO;
use Throwable;

final class MediaService
{
    public function __construct(
        private readonly MediaRepository $media,
        private readonly MediaStorage $storage,
        private readonly ImageProcessor $processor,
        private readonly PostRepository $posts,
        private readonly Config $config,
        private readonly ?ProjectRepository $projects = null,
        private readonly ?SkillRepository $skills = null,
    ) {
    }

    /**
     * @param array{search: ?string, mimeType: ?string, sort: string, page: int, perPage: int} $filters
     * @return array{media: list<array<string, mixed>>, total: int}
     */
    public function listMedia(array $filters): array
    {
        $result = $this->media->paginate($filters);
        return [
            'media' => array_map(fn (array $row): array => $this->serialize($row), $result['items']),
            'total' => $result['total'],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    public function getMedia(int $id): ?array
    {
        $row = $this->media->findById($id);
        if ($row === null) {
            return null;
        }
        $serialized = $this->serialize($row);
        $serialized['usage'] = $this->usageFor((string) $row['public_token']);
        return $serialized;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findByToken(string $token): ?array
    {
        $row = $this->media->findByToken($token);
        return $row === null ? null : $this->serialize($row);
    }

    /**
     * @param list<array{name: string, tmp_name: string, error: int, size: int, type?: string}> $files
     * @return list<array<string, mixed>>
     */
    public function uploadFiles(array $files): array
    {
        if ($files === []) {
            throw new ValidationException(['files' => 'Choose at least one image to upload.']);
        }
        $maxBatch = max(1, $this->config->int('MEDIA_MAX_BATCH_FILES', 10));
        if (count($files) > $maxBatch) {
            throw new ValidationException(['files' => 'You can upload at most ' . $maxBatch . ' images at a time.']);
        }
        $maxBatchBytes = max(1, $this->config->int('MEDIA_MAX_BATCH_BYTES', 52428800));
        $declaredBatchBytes = 0;
        foreach ($files as $file) {
            $declaredBatchBytes += (int) ($file['size'] ?? 0);
        }
        if ($declaredBatchBytes > $maxBatchBytes) {
            throw new HttpException(413, 'payload_too_large', 'The upload batch is too large.');
        }

        /** @var list<string> $createdTokens */
        $createdTokens = [];
        try {
            $ids = $this->media->transaction(function () use ($files, &$createdTokens): array {
                $ids = [];
                foreach ($files as $file) {
                    $token = $this->generateToken();
                    $createdTokens[] = $token;
                    $processed = $this->processor->process($file, $token, $this->storage);
                    $now = gmdate('Y-m-d H:i:s');
                    $ids[] = $this->media->create([
                        'public_token' => $token,
                        'original_filename' => $processed['original_filename'],
                        'storage_key' => $token,
                        'mime_type' => $processed['mime_type'],
                        'file_extension' => $processed['file_extension'],
                        'file_size' => $processed['file_size'],
                        'width' => $processed['width'],
                        'height' => $processed['height'],
                        'alt_text' => null,
                        'caption' => null,
                        'checksum' => $processed['checksum'],
                        'variants_json' => json_encode($processed['variants'], JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
                return $ids;
            });

            $items = [];
            foreach ($ids as $id) {
                $row = $this->media->findById((int) $id);
                if ($row !== null) {
                    $items[] = $this->serialize($row);
                }
            }
            return $items;
        } catch (Throwable $exception) {
            foreach ($createdTokens as $token) {
                $this->storage->deleteMedia($token);
            }
            throw $exception;
        }
    }

    /**
     * @param array<string, mixed> $payload
     * @return array<string, mixed>
     */
    public function updateMetadata(int $id, array $payload, \App\Validators\MediaMetadataValidator $validator): array
    {
        $row = $this->requireRow($id);
        $updates = $validator->validate($payload);
        $alt = array_key_exists('alt_text', $updates) ? $updates['alt_text'] : $row['alt_text'];
        $caption = array_key_exists('caption', $updates) ? $updates['caption'] : $row['caption'];
        $this->media->updateMetadata($id, [
            'alt_text' => $alt === null ? null : (string) $alt,
            'caption' => $caption === null ? null : (string) $caption,
        ]);
        $updated = $this->requireRow($id);
        $serialized = $this->serialize($updated);
        $serialized['usage'] = $this->usageFor((string) $updated['public_token']);
        return $serialized;
    }

    public function deleteMedia(int $id): void
    {
        $row = $this->requireRow($id);
        $token = (string) $row['public_token'];
        $usage = $this->usageFor($token);
        if ($usage !== []) {
            $summary = implode('; ', array_map(
                static fn (array $item): string => $item['title'] . ' (' . implode(', ', $item['locations']) . ')',
                $usage,
            ));
            throw new HttpException(
                409,
                'media_in_use',
                'This image is still used by an article. Remove it from the article before deleting it.',
                [],
                ['usage' => $summary],
            );
        }
        $this->media->deleteById($id);
        $this->storage->deleteMedia($token);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function usageFor(string $token): array
    {
        $usage = $this->posts->findUsageByMediaToken($token);
        if ($this->projects !== null) {
            $usage = array_merge($usage, $this->projects->findUsageByMediaToken($token));
        }
        if ($this->skills !== null) {
            $usage = array_merge($usage, $this->skills->findUsageByMediaToken($token));
        }
        return $usage;
    }

    /**
     * @return array<string, mixed>
     */
    private function requireRow(int $id): array
    {
        $row = $this->media->findById($id);
        if ($row === null) {
            throw new HttpException(404, 'not_found', 'The requested media asset was not found.');
        }
        return $row;
    }

    private function generateToken(): string
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $token = bin2hex(random_bytes(16));
            if (!$this->media->existsToken($token)) {
                return $token;
            }
        }
        throw new HttpException(500, 'server_error', 'Unable to allocate a media identifier.');
    }

    /**
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private function serialize(array $row): array
    {
        $token = (string) $row['public_token'];
        $rawVariants = $row['variants_json'] ?? '{}';
        if (is_string($rawVariants)) {
            $decoded = json_decode($rawVariants, true);
        } else {
            $decoded = is_array($rawVariants) ? $rawVariants : [];
        }
        $decoded = is_array($decoded) ? $decoded : [];

        $variants = [];
        foreach (MediaStorage::VARIANTS as $variant) {
            $meta = isset($decoded[$variant]) && is_array($decoded[$variant]) ? $decoded[$variant] : [];
            $variants[$variant] = [
                'url' => '/media/' . $token . '/' . $variant,
                'width' => (int) ($meta['width'] ?? $row['width']),
                'height' => (int) ($meta['height'] ?? $row['height']),
                'bytes' => (int) ($meta['bytes'] ?? 0),
            ];
        }

        return [
            'id' => (int) $row['id'],
            'publicToken' => $token,
            'originalFilename' => (string) $row['original_filename'],
            'mimeType' => (string) $row['mime_type'],
            'fileExtension' => (string) $row['file_extension'],
            'fileSize' => (int) $row['file_size'],
            'width' => (int) $row['width'],
            'height' => (int) $row['height'],
            'altText' => $row['alt_text'] === null ? null : (string) $row['alt_text'],
            'caption' => $row['caption'] === null ? null : (string) $row['caption'],
            'checksum' => (string) $row['checksum'],
            'variants' => $variants,
            'publicUrl' => $variants['large']['url'],
            'createdAt' => (string) $row['created_at'],
            'updatedAt' => (string) $row['updated_at'],
        ];
    }
}
