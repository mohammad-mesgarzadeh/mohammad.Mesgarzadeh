<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    exit(1);
}

$context = stream_context_create([
    'http' => [
        'timeout' => 3,
        'ignore_errors' => true,
    ],
]);

$body = @file_get_contents('http://127.0.0.1/api/health', false, $context);
$statusLine = $http_response_header[0] ?? '';

if ($body !== false && preg_match('#^HTTP/\S+\s+200\b#', $statusLine) === 1) {
    exit(0);
}

exit(1);
