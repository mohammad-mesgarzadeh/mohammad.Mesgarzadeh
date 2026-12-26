<?php

declare(strict_types=1);

use App\Core\Application;
use App\Core\Config;

error_reporting(E_ALL);
ini_set('display_errors', '0');
ini_set('log_errors', '1');

$backendRoot = dirname(__DIR__);
$autoload = $backendRoot . '/vendor/autoload.php';

if (!is_file($autoload)) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo '{"success":false,"error":{"code":"server_error","message":"The application dependencies are not installed."}}';
    exit;
}

require $autoload;
header_remove('X-Powered-By');

$config = Config::fromEnvironment($backendRoot);
$application = new Application($config);
$application->run();
