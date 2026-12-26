<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\Logger;
use PHPUnit\Framework\TestCase;

final class LoggerTest extends TestCase
{
    public function testRedactsSensitiveContextKeysAndStrings(): void
    {
        $path = sys_get_temp_dir() . '/mm-portfolio-log-' . bin2hex(random_bytes(4)) . '.log';

        try {
            $logger = new Logger($path);
            $logger->error('Unhandled exception', [
                'requestId' => 'req-1',
                'password' => 'plain-password',
                'nested' => ['authorization' => 'Bearer nested-token'],
                'message' => 'Connection failed: password=supersecret Authorization: Bearer abc.def',
            ]);

            $contents = (string) file_get_contents($path);
            $this->assertStringContainsString('[REDACTED]', $contents);
            $this->assertStringNotContainsString('plain-password', $contents);
            $this->assertStringNotContainsString('nested-token', $contents);
            $this->assertStringNotContainsString('supersecret', $contents);
            $this->assertStringNotContainsString('abc.def', $contents);
            $this->assertStringContainsString('req-1', $contents);
        } finally {
            @unlink($path);
        }
    }
}
