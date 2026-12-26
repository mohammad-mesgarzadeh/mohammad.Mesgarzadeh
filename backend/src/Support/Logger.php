<?php

declare(strict_types=1);

namespace App\Support;

final class Logger
{
    public function __construct(private readonly ?string $path = null)
    {
    }

    /**
     * @param array<string, mixed> $context
     */
    public function info(string $message, array $context = []): void
    {
        $this->write('info', $message, $context);
    }

    /**
     * @param array<string, mixed> $context
     */
    public function warning(string $message, array $context = []): void
    {
        $this->write('warning', $message, $context);
    }

    /**
     * @param array<string, mixed> $context
     */
    public function error(string $message, array $context = []): void
    {
        $this->write('error', $message, $context);
    }

    /**
     * @param array<string, mixed> $context
     */
    private function write(string $level, string $message, array $context): void
    {
        $entry = [
            'timestamp' => gmdate('c'),
            'level' => $level,
            'message' => $message,
        ];
        if ($context !== []) {
            $entry['context'] = $this->redact($context);
        }

        $line = json_encode($entry, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if ($line === false) {
            return;
        }

        if ($this->path !== null) {
            $directory = dirname($this->path);
            if ((is_dir($directory) || @mkdir($directory, 0775, true)) && is_writable($directory)) {
                if (@file_put_contents($this->path, $line . PHP_EOL, FILE_APPEND | LOCK_EX) !== false) {
                    return;
                }
            }
        }

        error_log($line);
    }

    /**
     * @param array<string, mixed> $context
     * @return array<string, mixed>
     */
    private function redact(array $context): array
    {
        $redacted = [];
        foreach ($context as $key => $value) {
            if (is_string($key) && preg_match('/password|secret|token|authorization|cookie/i', $key) === 1) {
                $redacted[$key] = '[REDACTED]';
            } elseif (is_array($value)) {
                $redacted[$key] = $this->redact($value);
            } elseif (is_string($value)) {
                $redacted[$key] = $this->redactString($value);
            } else {
                $redacted[$key] = $value;
            }
        }

        return $redacted;
    }

    private function redactString(string $value): string
    {
        $patterns = [
            '/\b(Authorization)\s*:\s*(?:Bearer\s+)?[^\s,;]+/i' => 'Authorization: [REDACTED]',
            '/\b(password|passwd|pwd|secret|token|cookie)(\s*[=:]\s*)("[^"]*"|\'[^\']*\'|[^\s,;]+)/i' => '$1$2[REDACTED]',
        ];

        foreach ($patterns as $pattern => $replacement) {
            $sanitized = preg_replace($pattern, $replacement, $value);
            if ($sanitized !== null) {
                $value = $sanitized;
            }
        }

        return $value;
    }
}
