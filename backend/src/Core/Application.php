<?php

declare(strict_types=1);

namespace App\Core;

use App\Controllers\ContactController;
use App\Controllers\HealthController;
use App\Middleware\CorsMiddleware;
use App\Middleware\RateLimitMiddleware;
use App\Repositories\ContactRepository;
use App\Services\ContactService;
use App\Services\RateLimiter;
use App\Support\Logger;
use App\Validators\ContactValidator;
use Throwable;

final class Application
{
    private readonly Database $database;
    private readonly Logger $logger;
    private readonly ExceptionHandler $exceptionHandler;

    public function __construct(
        private readonly Config $config,
        ?Logger $logger = null,
        ?Database $database = null,
    ) {
        $this->logger = $logger ?? new Logger($this->config->path((string) $this->config->get('LOG_PATH', 'storage/logs/app.log')));
        $this->database = $database ?? new Database($this->config);
        $this->exceptionHandler = new ExceptionHandler($this->logger);
    }

    public function handle(?Request $request = null, ?string $requestId = null): Response
    {
        $requestId ??= bin2hex(random_bytes(12));
        $cors = new CorsMiddleware($this->config);
        $requestForCors = null;

        try {
            $maxRequestBytes = max(1, $this->config->int('MAX_REQUEST_BYTES', 65536));
            if ($request === null) {
                $request = Request::fromGlobals($maxRequestBytes);
            }
            $requestForCors = $request;

            if ($request->isBodyTooLarge() || strlen($request->body()) > $maxRequestBytes) {
                throw new HttpException(413, 'payload_too_large', 'Request body is too large.');
            }

            $cors->assertOriginAllowed($request);
            if ($request->method() === 'OPTIONS') {
                return $cors->apply($request, Response::noContent(['X-Request-Id' => $requestId]));
            }

            $response = $this->router()->dispatch($request, $requestId);
        } catch (Throwable $exception) {
            $response = $this->exceptionHandler->handle($exception, $requestId);
        }

        return $requestForCors instanceof Request ? $cors->apply($requestForCors, $response) : $response;
    }

    public function run(): void
    {
        $this->handle()->send();
    }

    private function router(): Router
    {
        $router = new Router();

        $router->get('/api/health', function (Request $request, string $requestId): Response {
            return (new HealthController($this->database, $this->logger))->handle($request, $requestId);
        });

        $router->post('/api/contact', function (Request $request, string $requestId): Response {
            $contactConfig = require $this->config->basePath() . '/config/contact.php';
            $pdo = $this->database->connection();

            $rateLimiter = new RateLimiter(
                $pdo,
                max(1, $this->config->int('RATE_LIMIT_MAX_ATTEMPTS', 5)),
                max(1, $this->config->int('RATE_LIMIT_WINDOW_SECONDS', 3600)),
            );
            (new RateLimitMiddleware($rateLimiter, 'contact'))->handle($request);

            $validator = new ContactValidator($contactConfig['allowed_services'] ?? []);
            $service = new ContactService($validator, new ContactRepository($pdo), $this->logger);

            return (new ContactController($service))->handle($request, $requestId);
        });

        return $router;
    }
}
