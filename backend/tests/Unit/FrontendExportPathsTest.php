<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Support\FrontendExportPaths;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class FrontendExportPathsTest extends TestCase
{
    private string $base;

    protected function setUp(): void
    {
        $this->base = sys_get_temp_dir() . '/mm-export-paths-' . bin2hex(random_bytes(6));
        foreach (['/frontend/src/data/generated', '/frontend/public', '/frontend/dist', '/backend', '/outside', '/frontend2'] as $dir) {
            mkdir($this->base . $dir, 0777, true);
        }
    }

    protected function tearDown(): void
    {
        $this->removeDirectory($this->base);
    }

    public function testFrontendRootUsesConfiguredValueOrSiblingFrontendDirectory(): void
    {
        $originalEnv = $_ENV;
        $originalServer = $_SERVER;
        $originalPutenv = getenv('FRONTEND_ROOT');
        $frontendRoot = $this->base . '/frontend';

        try {
            unset($_ENV['FRONTEND_ROOT'], $_SERVER['FRONTEND_ROOT']);
            putenv('FRONTEND_ROOT');

            $this->assertSame($frontendRoot, FrontendExportPaths::frontendRoot($this->base . '/backend'));
            $this->assertSame($frontendRoot . '/src/data/generated', FrontendExportPaths::generatedDir($this->base . '/backend'));
            $this->assertSame($frontendRoot . '/public', FrontendExportPaths::publicDir($this->base . '/backend'));

            $_ENV['FRONTEND_ROOT'] = $frontendRoot;
            $this->assertSame($frontendRoot, FrontendExportPaths::frontendRoot($this->base . '/backend'));
        } finally {
            $_ENV = $originalEnv;
            $_SERVER = $originalServer;
            if ($originalPutenv === false) {
                putenv('FRONTEND_ROOT');
            } else {
                putenv('FRONTEND_ROOT=' . $originalPutenv);
            }
        }
    }

    public function testEnsureWithinAllowsRelativeAndAbsolutePathsInsideFrontendRoot(): void
    {
        $root = $this->base . '/frontend';

        $this->assertSame(
            $root . '/src/data/generated/blog.json',
            FrontendExportPaths::ensureWithin($root, 'src/data/generated/blog.json'),
        );
        $this->assertSame(
            $root . '/public/sitemap.xml',
            FrontendExportPaths::ensureWithin($root, $root . '/public/sitemap.xml'),
        );
        $this->assertSame(
            $root . '/dist/index.html',
            FrontendExportPaths::ensureWithin($root, 'dist/index.html'),
        );
    }

    public function testEnsureWithinRejectsEscapingPathsRootAndMissingParents(): void
    {
        $root = $this->base . '/frontend';
        $escapes = [
            $root . '/../outside/evil.json',
            $this->base . '/outside/evil.json',
            $this->base . '/frontend2/evil.json',
            'src/data/generated/../../../outside/evil.json',
            $root,
            $root . '/',
            'missing-dir/evil.json',
        ];

        foreach ($escapes as $path) {
            try {
                FrontendExportPaths::ensureWithin($root, $path);
                $this->fail('Expected export path to be rejected: ' . $path);
            } catch (RuntimeException $exception) {
                $this->assertContains(
                    $exception->getMessage(),
                    [
                        'Export destination must stay inside the frontend directory.',
                        'Export destination directory does not exist.',
                    ],
                );
            }
        }
    }

    public function testEnsureWithinRejectsSymlinkParentsOutsideFrontendRoot(): void
    {
        $root = $this->base . '/frontend';
        if (!@symlink($this->base . '/outside', $root . '/escape')) {
            $this->markTestSkipped('Symlinks are not available in this environment.');
        }

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('Export destination must stay inside the frontend directory.');
        FrontendExportPaths::ensureWithin($root, 'escape/evil.json');
    }

    private function removeDirectory(string $directory): void
    {
        if (!is_dir($directory) || is_link($directory)) {
            if (is_link($directory) || is_file($directory)) {
                @unlink($directory);
            }
            return;
        }

        $entries = scandir($directory);
        if ($entries !== false) {
            foreach ($entries as $entry) {
                if ($entry === '.' || $entry === '..') {
                    continue;
                }
                $this->removeDirectory($directory . '/' . $entry);
            }
        }
        @rmdir($directory);
    }
}
