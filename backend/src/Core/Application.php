<?php

declare(strict_types=1);

namespace App\Core;

use App\Controllers\AdminDashboardController;
use App\Controllers\AdminMessageController;
use App\Controllers\AuthController;
use App\Controllers\ContactController;
use App\Controllers\HealthController;
use App\Middleware\AdminAuthMiddleware;
use App\Middleware\CorsMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Middleware\RateLimitMiddleware;
use App\Repositories\AdminRepository;
use App\Repositories\ContactRepository;
use App\Services\AdminAuthService;
use App\Services\ContactService;
use App\Services\RateLimiter;
use App\Support\Logger;
use App\Validators\ContactValidator;
use App\Validators\MessageQueryValidator;
use PDO;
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

        $router->get('/api/auth/csrf', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();

            return (new AuthController($this->adminAuthService($pdo, $session), $session))->csrf($request, $requestId);
        });

        $router->post('/api/auth/login', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            (new CsrfMiddleware($session))->handle($request);

            return (new AuthController($this->adminAuthService($pdo, $session), $session))->login($request, $requestId);
        });

        $router->post('/api/auth/logout', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            (new CsrfMiddleware($session))->handle($request);

            return (new AuthController($this->adminAuthService($pdo, $session), $session))->logout($request, $requestId);
        });

        $router->get('/api/auth/me', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();

            return (new AuthController($this->adminAuthService($pdo, $session), $session))->me($request, $requestId);
        });

        $router->get('/api/admin/dashboard', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminDashboardController(new ContactRepository($pdo)))->handle($request, $requestId);
        });

        $router->get('/api/admin/messages', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminMessageController(new ContactRepository($pdo), new MessageQueryValidator()))
                ->index($request, $requestId);
        });

        $router->get('/api/admin/messages/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminMessageController(new ContactRepository($pdo), new MessageQueryValidator()))
                ->show($request, $requestId, $params);
        });

        $router->patch('/api/admin/messages/{id}/status', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminMessageController(new ContactRepository($pdo), new MessageQueryValidator()))
                ->updateStatus($request, $requestId, $params);
        });

        return $router;
    }

    private function session(): SessionManager
    {
        return new SessionManager($this->config);
    }

    private function adminAuthService(PDO $pdo, ?SessionManager $session = null): AdminAuthService
    {
        $session ??= $this->session();
        $limiter = new RateLimiter(
            $pdo,
            max(1, $this->config->int('ADMIN_LOGIN_MAX_ATTEMPTS', 5)),
            max(1, $this->config->int('ADMIN_LOGIN_WINDOW_SECONDS', 900)),
        );

        return new AdminAuthService($session, new AdminRepository($pdo), $limiter, $this->logger);
    }

    private function requireAdmin(Request $request, PDO $pdo, ?SessionManager $session = null): void
    {
        $auth = $this->adminAuthService($pdo, $session);
        (new AdminAuthMiddleware($auth))->handle($request);
    }
}
