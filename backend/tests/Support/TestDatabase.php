<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Core\Application;
use App\Core\Config;
use App\Core\Database;
use App\Core\Request;
use App\Core\Response;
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
        $pdo->exec(
            'CREATE TABLE administrators (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT \'admin\',
                is_active INTEGER NOT NULL DEFAULT 1,
                last_login_at TEXT NULL,
                password_changed_at TEXT NULL,
                auth_version INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                description TEXT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE tags (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE posts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                excerpt TEXT NULL,
                content_json TEXT NOT NULL,
                cover_image_url TEXT NULL,
                status TEXT NOT NULL DEFAULT \'draft\',
                is_featured INTEGER NOT NULL DEFAULT 0,
                category_id INTEGER NULL,
                meta_title TEXT NULL,
                meta_description TEXT NULL,
                published_at TEXT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE post_tags (
                post_id INTEGER NOT NULL,
                tag_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                PRIMARY KEY (post_id, tag_id)
            )',
        );
        $pdo->exec(
            'CREATE TABLE project_categories (
                id TEXT PRIMARY KEY NOT NULL,
                label TEXT NOT NULL,
                short_label TEXT NOT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                short_description TEXT NOT NULL,
                description TEXT NULL,
                category_id TEXT NOT NULL,
                features_json TEXT NOT NULL,
                technologies_json TEXT NOT NULL,
                github_url TEXT NULL,
                live_url TEXT NULL,
                cover_image_url TEXT NULL,
                image_alt TEXT NULL,
                image_width INTEGER NULL,
                image_height INTEGER NULL,
                accent TEXT NOT NULL DEFAULT \'terracotta\',
                featured INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT \'draft\',
                display_order INTEGER NOT NULL DEFAULT 0,
                meta_title TEXT NULL,
                meta_description TEXT NULL,
                is_imported INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE services (
                id TEXT PRIMARY KEY NOT NULL,
                number TEXT NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                detailed_description TEXT NULL,
                icon TEXT NULL,
                deliverables_json TEXT NOT NULL,
                related_project_slugs_json TEXT NOT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                is_active INTEGER NOT NULL DEFAULT 1,
                is_imported INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE skill_categories (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE skills (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                slug TEXT NOT NULL UNIQUE,
                category_id TEXT NOT NULL,
                icon TEXT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                featured INTEGER NOT NULL DEFAULT 0,
                is_active INTEGER NOT NULL DEFAULT 1,
                is_imported INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE experiences (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                position_title TEXT NOT NULL,
                organization TEXT NOT NULL,
                employment_type TEXT NULL,
                location TEXT NULL,
                description TEXT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NULL,
                is_current INTEGER NOT NULL DEFAULT 0,
                technologies_json TEXT NOT NULL,
                display_order INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT \'draft\',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE content_imports (
                import_key TEXT PRIMARY KEY NOT NULL,
                source TEXT NOT NULL,
                schema_version INTEGER NOT NULL DEFAULT 1,
                result_json TEXT NULL,
                imported_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE site_profile (
                id INTEGER PRIMARY KEY NOT NULL,
                full_name TEXT NOT NULL,
                professional_title TEXT NOT NULL,
                short_bio TEXT NOT NULL,
                biography TEXT NULL,
                location TEXT NULL,
                avatar_media_id INTEGER NULL,
                avatar_url TEXT NULL,
                public_email TEXT NULL,
                resume_url TEXT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE site_settings (
                setting_key TEXT PRIMARY KEY NOT NULL,
                setting_value_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );
        $pdo->exec(
            'CREATE TABLE media (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                public_token TEXT NOT NULL UNIQUE,
                original_filename TEXT NOT NULL,
                storage_key TEXT NOT NULL UNIQUE,
                mime_type TEXT NOT NULL,
                file_extension TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                width INTEGER NOT NULL,
                height INTEGER NOT NULL,
                alt_text TEXT NULL,
                caption TEXT NULL,
                checksum TEXT NOT NULL,
                variants_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )',
        );

        $pdo->exec(
            'CREATE TABLE content_translations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                locale TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT \'draft\',
                slug TEXT NULL,
                fields_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                UNIQUE (entity_type, entity_id, locale),
                UNIQUE (entity_type, locale, slug)
            )',
        );

        return $pdo;
    }

    public static function mediaStoragePath(): string
    {
        return sys_get_temp_dir() . '/mm-portfolio-media-tests-' . getmypid();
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
            'ADMIN_LOGIN_MAX_ATTEMPTS' => '5',
            'ADMIN_LOGIN_WINDOW_SECONDS' => '900',
            'SESSION_IDLE_TIMEOUT' => '1800',
            'SESSION_ABSOLUTE_LIFETIME' => '28800',
            'LOG_PATH' => 'storage/logs/test.log',
            'MEDIA_STORAGE_PATH' => self::mediaStoragePath(),
            'MEDIA_MAX_FILE_BYTES' => '5242880',
            'MEDIA_MAX_WIDTH' => '8000',
            'MEDIA_MAX_HEIGHT' => '8000',
            'MEDIA_MAX_PIXELS' => '40000000',
            'MEDIA_MAX_BATCH_FILES' => '10',
            'MEDIA_MAX_BATCH_BYTES' => '52428800',
            'MEDIA_WEBP_QUALITY' => '82',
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

    /**
     * @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    public static function createAdmin(PDO $pdo, array $overrides = []): array
    {
        $data = array_merge([
            'name' => 'Site Administrator',
            'email' => 'admin@example.test',
            'password' => 'CorrectHorseBatteryStaple!',
            'role' => 'admin',
            'is_active' => 1,
        ], $overrides);

        $now = gmdate('Y-m-d H:i:s');
        $statement = $pdo->prepare(
            'INSERT INTO administrators (name, email, password_hash, role, is_active, password_changed_at, created_at, updated_at)
             VALUES (:name, :email, :password_hash, :role, :is_active, :password_changed_at, :created_at, :updated_at)',
        );
        $statement->execute([
            ':name' => $data['name'],
            ':email' => $data['email'],
            ':password_hash' => password_hash((string) $data['password'], PASSWORD_DEFAULT),
            ':role' => $data['role'],
            ':is_active' => (int) $data['is_active'],
            ':password_changed_at' => $now,
            ':created_at' => $now,
            ':updated_at' => $now,
        ]);

        $data['id'] = (int) $pdo->lastInsertId();
        return $data;
    }

    public static function resetSession(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            @session_start();
        }
        if (session_status() === PHP_SESSION_ACTIVE) {
            $_SESSION = [];
            @session_regenerate_id(true);
        }
    }

    public static function csrfToken(Application $app): string
    {
        $response = $app->handle(Request::create('GET', '/api/auth/csrf'));
        return (string) ($response->jsonData()['data']['csrfToken'] ?? '');
    }

    /**
     * @param array<string, string> $extraHeaders
     */
    public static function loginRequest(
        Application $app,
        string $email,
        string $password,
        string $csrfToken,
        string $clientIp = '127.0.0.1',
        array $extraHeaders = [],
    ): Response {
        return $app->handle(self::jsonRequest(
            'POST',
            '/api/auth/login',
            ['email' => $email, 'password' => $password],
            $clientIp,
            array_merge(['X-CSRF-Token' => $csrfToken], $extraHeaders),
        ));
    }

    /**
     * @return array<string, mixed>
     */
    public static function loginAdmin(Application $app, string $email = 'admin@example.test', string $password = 'CorrectHorseBatteryStaple!', string $clientIp = '127.0.0.1'): array
    {
        $csrf = self::csrfToken($app);
        $response = self::loginRequest($app, $email, $password, $csrf, $clientIp);
        return $response->jsonData();
    }

    /**
     * @param array<string, mixed> $override
     */
    public static function insertMessage(PDO $pdo, array $override = []): int
    {
        $data = array_merge([
            'name' => 'Ada Lovelace',
            'email' => 'ada@example.com',
            'subject' => 'New portfolio website',
            'service' => 'website-development',
            'budget' => 'Flexible',
            'message' => 'I would like to discuss a new portfolio website project.',
            'status' => 'new',
            'created_at' => gmdate('Y-m-d H:i:s'),
            'updated_at' => gmdate('Y-m-d H:i:s'),
        ], $override);

        $statement = $pdo->prepare(
            'INSERT INTO contact_messages (name, email, subject, service, budget, message, status, created_at, updated_at)
             VALUES (:name, :email, :subject, :service, :budget, :message, :status, :created_at, :updated_at)',
        );
        $statement->execute([
            ':name' => $data['name'],
            ':email' => $data['email'],
            ':subject' => $data['subject'],
            ':service' => $data['service'],
            ':budget' => $data['budget'],
            ':message' => $data['message'],
            ':status' => $data['status'],
            ':created_at' => $data['created_at'],
            ':updated_at' => $data['updated_at'],
        ]);

        return (int) $pdo->lastInsertId();
    }
}
