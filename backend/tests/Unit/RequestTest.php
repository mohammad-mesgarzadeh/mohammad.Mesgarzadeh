<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Request;
use PHPUnit\Framework\TestCase;

final class RequestTest extends TestCase
{
    public function testFromGlobalsFlagsOversizedContentLengthWithoutReadingBody(): void
    {
        $originalServer = $_SERVER;
        $originalGet = $_GET;

        $_SERVER = array_merge($originalServer, [
            'REQUEST_METHOD' => 'POST',
            'REQUEST_URI' => '/api/contact?source=test',
            'CONTENT_LENGTH' => '9999',
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_HOST' => 'localhost:8080',
            'REMOTE_ADDR' => '192.0.2.5',
        ]);
        $_GET = ['source' => 'test'];

        try {
            $request = Request::fromGlobals(1024);

            $this->assertTrue($request->isBodyTooLarge());
            $this->assertSame('', $request->body());
            $this->assertSame('/api/contact', $request->path());
            $this->assertSame('POST', $request->method());
            $this->assertSame('192.0.2.5', $request->clientIp());
            $this->assertSame('http://localhost:5173', $request->origin());
        } finally {
            $_SERVER = $originalServer;
            $_GET = $originalGet;
        }
    }

    public function testFromGlobalsKeepsNormalRequestsBelowLimit(): void
    {
        $originalServer = $_SERVER;
        $originalGet = $_GET;

        $_SERVER = array_merge($originalServer, [
            'REQUEST_METHOD' => 'GET',
            'REQUEST_URI' => '/api/health/',
            'HTTP_HOST' => 'localhost:8080',
        ]);
        $_GET = [];

        try {
            $request = Request::fromGlobals(1024);

            $this->assertFalse($request->isBodyTooLarge());
            $this->assertSame('/api/health', $request->path());
        } finally {
            $_SERVER = $originalServer;
            $_GET = $originalGet;
        }
    }
}
