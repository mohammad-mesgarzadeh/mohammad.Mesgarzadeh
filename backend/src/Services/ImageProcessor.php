<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Config;
use App\Core\HttpException;
use GdImage;

final class ImageProcessor
{
    private const ALLOWED_TYPES = [
        'image/jpeg' => ['extension' => 'jpg', 'extensions' => ['jpg', 'jpeg']],
        'image/png' => ['extension' => 'png', 'extensions' => ['png']],
        'image/webp' => ['extension' => 'webp', 'extensions' => ['webp']],
    ];

    private const VARIANT_DIMENSIONS = [
        'thumb' => 320,
        'medium' => 640,
        'large' => 1200,
    ];

    public function __construct(private readonly Config $config)
    {
    }

    /**
     * @param array{name: string, tmp_name: string, error: int, size: int, type?: string} $file
     * @return array<string, mixed>
     */
    public function process(array $file, string $token, MediaStorage $storage): array
    {
        $this->assertWebpSupport();

        $error = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($error !== UPLOAD_ERR_OK) {
            throw match ($error) {
                UPLOAD_ERR_NO_FILE => new HttpException(422, 'invalid_image', 'Choose an image to upload.'),
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => new HttpException(413, 'payload_too_large', 'The image exceeds the server upload limit.'),
                default => new HttpException(422, 'invalid_image', 'The image upload did not complete. Please try again.'),
            };
        }

        $temporaryPath = (string) ($file['tmp_name'] ?? '');
        if ($temporaryPath === '' || !is_file($temporaryPath)) {
            throw new HttpException(422, 'invalid_image', 'The uploaded image could not be read.');
        }
        if (PHP_SAPI !== 'cli' && !is_uploaded_file($temporaryPath)) {
            throw new HttpException(422, 'invalid_image', 'The uploaded image could not be verified.');
        }

        $maxFileBytes = max(1, $this->config->int('MEDIA_MAX_FILE_BYTES', 5242880));
        $actualSize = filesize($temporaryPath);
        if ($actualSize === false || $actualSize <= 0) {
            throw new HttpException(422, 'invalid_image', 'The uploaded image is empty.');
        }
        if ($actualSize > $maxFileBytes) {
            throw new HttpException(413, 'payload_too_large', 'Each image must be ' . $this->formattedLimit($maxFileBytes) . ' or smaller.');
        }

        $originalFilename = $this->sanitizeFilename((string) ($file['name'] ?? 'image'));
        $extension = strtolower((string) pathinfo($originalFilename, PATHINFO_EXTENSION));
        if (!in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true)) {
            throw new HttpException(422, 'invalid_image', 'Only JPEG, PNG, and WebP images are supported.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($temporaryPath);
        if (!is_string($mime) || !isset(self::ALLOWED_TYPES[$mime])) {
            throw new HttpException(422, 'invalid_image', 'Only JPEG, PNG, and WebP images are supported.');
        }
        if (!in_array($extension, self::ALLOWED_TYPES[$mime]['extensions'], true)) {
            throw new HttpException(422, 'invalid_image', 'The file extension does not match the image type.');
        }

        $info = @getimagesize($temporaryPath);
        if (!is_array($info) || !isset($info[0], $info[1]) || ($info['mime'] ?? null) !== $mime) {
            throw new HttpException(422, 'invalid_image', 'The image data is corrupted or invalid.');
        }

        $width = (int) $info[0];
        $height = (int) $info[1];
        $maxWidth = max(1, $this->config->int('MEDIA_MAX_WIDTH', 8000));
        $maxHeight = max(1, $this->config->int('MEDIA_MAX_HEIGHT', 8000));
        $maxPixels = max(1, $this->config->int('MEDIA_MAX_PIXELS', 40000000));
        if ($width < 1 || $height < 1) {
            throw new HttpException(422, 'invalid_image', 'The image dimensions are invalid.');
        }
        if ($width > $maxWidth || $height > $maxHeight) {
            throw new HttpException(422, 'invalid_image', 'Images may be at most ' . $maxWidth . ' × ' . $maxHeight . ' pixels.');
        }
        if ($width * $height > $maxPixels) {
            throw new HttpException(422, 'invalid_image', 'The image contains too many pixels.');
        }
        $this->assertMemoryFor($width, $height);

        $image = $this->decode($temporaryPath, $mime);
        $image = $this->applyOrientation($image, $temporaryPath, $mime);
        if (function_exists('imagepalettetotruecolor') && !imageistruecolor($image)) {
            imagepalettetotruecolor($image);
        }

        $width = imagesx($image);
        $height = imagesy($image);
        $checksum = hash_file('sha256', $temporaryPath);
        $quality = max(40, min(95, $this->config->int('MEDIA_WEBP_QUALITY', 82)));

        $originalBinary = $this->encodeWebp($image, $width, $height, $quality);
        $storage->write($token, MediaStorage::PRIVATE_ORIGINAL, $originalBinary);

        $variants = [];
        foreach (self::VARIANT_DIMENSIONS as $name => $maxDimension) {
            [$targetWidth, $targetHeight] = $this->fitWithin($width, $height, $maxDimension);
            $binary = $targetWidth === $width && $targetHeight === $height
                ? $originalBinary
                : $this->encodeWebp($image, $targetWidth, $targetHeight, $quality);
            $bytes = $storage->write($token, $name, $binary);
            $variants[$name] = [
                'width' => $targetWidth,
                'height' => $targetHeight,
                'bytes' => $bytes,
            ];
        }
        imagedestroy($image);

        return [
            'original_filename' => $originalFilename,
            'mime_type' => $mime,
            'file_extension' => $extension,
            'file_size' => $actualSize,
            'width' => $width,
            'height' => $height,
            'checksum' => is_string($checksum) ? $checksum : '',
            'variants' => $variants,
        ];
    }

    private function assertWebpSupport(): void
    {
        if (!extension_loaded('gd') || !function_exists('imagewebp') || !function_exists('imagecreatefromwebp')) {
            throw new HttpException(500, 'media_processing_unavailable', 'WebP image processing is not available on this server.');
        }
        $info = gd_info();
        if (empty($info['WebP Support'])) {
            throw new HttpException(500, 'media_processing_unavailable', 'WebP image processing is not available on this server.');
        }
    }

    private function decode(string $path, string $mime): GdImage
    {
        $image = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($path),
            'image/png' => @imagecreatefrompng($path),
            'image/webp' => @imagecreatefromwebp($path),
            default => false,
        };
        if (!$image instanceof GdImage) {
            throw new HttpException(422, 'invalid_image', 'The image data is corrupted or invalid.');
        }
        return $image;
    }

    private function applyOrientation(GdImage $image, string $path, string $mime): GdImage
    {
        if ($mime !== 'image/jpeg' || !function_exists('exif_read_data')) {
            return $image;
        }
        $exif = @exif_read_data($path);
        $orientation = is_array($exif) ? (int) ($exif['Orientation'] ?? 1) : 1;
        $rotated = match ($orientation) {
            3 => imagerotate($image, 180, 0),
            6 => imagerotate($image, -90, 0),
            8 => imagerotate($image, 90, 0),
            default => null,
        };
        if (is_object($rotated)) {
            imagedestroy($image);
            return $rotated;
        }
        if ($orientation === 2) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        } elseif ($orientation === 4) {
            imageflip($image, IMG_FLIP_VERTICAL);
        } elseif ($orientation === 5) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
            $flipped = imagerotate($image, -90, 0);
            if (is_object($flipped)) {
                imagedestroy($image);
                return $flipped;
            }
        } elseif ($orientation === 7) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
            $flipped = imagerotate($image, 90, 0);
            if (is_object($flipped)) {
                imagedestroy($image);
                return $flipped;
            }
        }
        return $image;
    }

    private function encodeWebp(GdImage $source, int $width, int $height, int $quality): string
    {
        $canvas = imagecreatetruecolor($width, $height);
        if (!$canvas instanceof GdImage) {
            throw new HttpException(500, 'media_processing_unavailable', 'Unable to prepare image output.');
        }
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefilledrectangle($canvas, 0, 0, $width, $height, $transparent);
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $width, $height, imagesx($source), imagesy($source));

        ob_start();
        $ok = imagewebp($canvas, null, $quality);
        $binary = ob_get_clean();
        imagedestroy($canvas);
        if (!$ok || !is_string($binary) || $binary === '') {
            throw new HttpException(500, 'media_processing_unavailable', 'Unable to process the image into WebP.');
        }
        return $binary;
    }

    /**
     * @return array{0: int, 1: int}
     */
    private function fitWithin(int $width, int $height, int $maxDimension): array
    {
        if ($width <= $maxDimension && $height <= $maxDimension) {
            return [$width, $height];
        }
        $scale = min($maxDimension / $width, $maxDimension / $height);
        return [
            max(1, (int) round($width * $scale)),
            max(1, (int) round($height * $scale)),
        ];
    }

    private function assertMemoryFor(int $width, int $height): void
    {
        $limit = $this->memoryLimitBytes();
        if ($limit <= 0) {
            return;
        }
        $estimate = $width * $height * 5 + 8 * 1024 * 1024;
        if ($estimate > $limit) {
            throw new HttpException(422, 'invalid_image', 'The image dimensions require too much memory to process.');
        }
    }

    private function memoryLimitBytes(): int
    {
        $raw = trim((string) ini_get('memory_limit'));
        if ($raw === '' || $raw === '-1') {
            return -1;
        }
        $unit = strtolower(substr($raw, -1));
        $value = (int) $raw;
        return match ($unit) {
            'g' => $value * 1024 * 1024 * 1024,
            'm' => $value * 1024 * 1024,
            'k' => $value * 1024,
            default => $value,
        };
    }

    private function sanitizeFilename(string $filename): string
    {
        $name = basename($filename);
        $name = preg_replace('/[\x00-\x1F\x7F]/', '', $name) ?? '';
        $name = trim($name);
        if ($name === '') {
            $name = 'image';
        }
        return mb_substr($name, 0, 255, 'UTF-8');
    }

    private function formattedLimit(int $bytes): string
    {
        if ($bytes % (1024 * 1024) === 0) {
            return (string) ($bytes / (1024 * 1024)) . ' MB';
        }
        return (string) max(1, (int) floor($bytes / 1024)) . ' KB';
    }
}
