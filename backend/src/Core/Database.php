<?php

declare(strict_types=1);

namespace App\Core;

use PDO;
use Throwable;

class Database
{
    private ?PDO $pdo = null;

    public function __construct(
        private readonly Config $config,
        ?PDO $pdo = null,
    ) {
        $this->pdo = $pdo;
    }

    public function connection(): PDO
    {
        if ($this->pdo instanceof PDO) {
            return $this->pdo;
        }

        $host = $this->config->get('DB_HOST', '127.0.0.1');
        $port = $this->config->int('DB_PORT', 3306);
        $database = $this->config->get('DB_DATABASE', '');
        $charset = $this->config->get('DB_CHARSET', 'utf8mb4');
        $username = $this->config->get('DB_USERNAME', '');
        $password = $this->config->get('DB_PASSWORD', '');

        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $host, $port, $database, $charset);
        $pdo = new PDO($dsn, $username, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_STRINGIFY_FETCHES => false,
        ]);
        if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql') {
            $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
        }

        $this->pdo = $pdo;
        return $this->pdo;
    }

    public function ping(): bool
    {
        try {
            $this->connection()->query('SELECT 1');
            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
