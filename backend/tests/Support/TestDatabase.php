<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Core\Application;
use App\Core\Config;
use App\Core\Database;
use App\Core\Request;
use App\Support\Logger;
use PDO;

final class TestDatabase
{
    public static function pdo(): PDO
    {
        $pdo = new PDO('sqlite::memory:');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

        $pdo->exec(
            'CREATE TABLE contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                subject TEXT NOT NULL,
                service TEXT NOT NULL,
                budget TEXT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT \'new\',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE rate_limit_buckets (
                rate_key TEXT PRIMARY KEY NOT NULL,
                window_started_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL
            )',
        );

        return $pdo;
    }

    /**
     * @param array<string, mixed> $overrides
     */
    public static function config(array $overrides = []): Config
    {
        return new Config(array_merge([
            'CORS_ALLOWED_ORIGINS' => 'http://localhost:5173',
            'MAX_REQUEST_BYTES' => '65536',
            'RATE_LIMIT_MAX_ATTEMPTS' => '5',
            'RATE_LIMIT_WINDOW_SECONDS' => '3600',
            'LOG_PATH' => 'storage/logs/test.log',
        ], $overrides), dirname(__DIR__, 2));
    }

    /**
     * @param array<string, mixed> $overrides
     */
    public static function app(PDO $pdo, array $overrides = []): Application
    {
        $config = self::config($overrides);

        return new Application($config, new Logger(null), new Database($config, $pdo));
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $headers
     */
    public static function jsonRequest(
        string $method,
        string $path,
        array $payload,
        string $clientIp = '127.0.0.1',
        array $headers = [],
    ): Request {
        $body = json_encode((object) $payload, JSON_THROW_ON_ERROR);

        return Request::create($method, $path, array_merge([
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ], $headers), [], $body, $clientIp);
    }

    /**
     * @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    public static function validPayload(array $overrides = []): array
    {
        return array_merge([
            'name' => '  Ada Lovelace  ',
            'email' => '  ada@example.com  ',
            'subject' => '  New portfolio website  ',
            'service' => 'website-development',
            'budget' => '  Flexible  ',
            'message' => "  I would like to discuss a new portfolio website.\nSecond line.  ",
            'website' => '',
        ], $overrides);
    }

    public static function countRows(PDO $pdo): int
    {
        return (int) $pdo->query('SELECT COUNT(*) FROM contact_messages')->fetchColumn();
    }
}
