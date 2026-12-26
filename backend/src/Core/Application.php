<?php

declare(strict_types=1);

namespace App\Core;

use App\Controllers\AdminCategoryController;
use App\Controllers\AdminDashboardController;
use App\Controllers\AdminMediaController;
use App\Controllers\AdminMessageController;
use App\Controllers\AdminPostController;
use App\Controllers\AdminTagController;
use App\Controllers\AuthController;
use App\Controllers\ContactController;
use App\Controllers\HealthController;
use App\Controllers\PublicBlogController;
use App\Controllers\PublicMediaController;
use App\Middleware\AdminAuthMiddleware;
use App\Middleware\CorsMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Middleware\RateLimitMiddleware;
use App\Repositories\AdminRepository;
use App\Repositories\CategoryRepository;
use App\Repositories\ContactRepository;
use App\Repositories\MediaRepository;
use App\Repositories\PostRepository;
use App\Repositories\TagRepository;
use App\Services\AdminAuthService;
use App\Services\ContactService;
use App\Services\ImageProcessor;
use App\Services\MediaService;
use App\Services\MediaStorage;
use App\Services\PostService;
use App\Services\RateLimiter;
use App\Support\Logger;
use App\Validators\ContactValidator;
use App\Validators\EditorContentValidator;
use App\Validators\MediaMetadataValidator;
use App\Validators\MediaQueryValidator;
use App\Validators\MessageQueryValidator;
use App\Validators\PostQueryValidator;
use App\Validators\PostValidator;
use App\Validators\TaxonomyValidator;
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
            $defaultLimit = max(1, $this->config->int('MAX_REQUEST_BYTES', 65536));
            $postLimit = max($defaultLimit, $this->config->int('MAX_POST_REQUEST_BYTES', 262144));
            $mediaLimit = max($defaultLimit, $this->config->int('MEDIA_MAX_BATCH_BYTES', 52428800));
            if ($request === null) {
                $request = Request::fromGlobals($this->requestLimitForGlobals($defaultLimit, $postLimit, $mediaLimit));
            }
            $requestForCors = $request;

            $path = $request->path();
            if ($request->method() === 'POST' && $path === '/api/admin/media') {
                $maxRequestBytes = $mediaLimit;
            } elseif (str_starts_with($path, '/api/admin/posts')) {
                $maxRequestBytes = $postLimit;
            } else {
                $maxRequestBytes = $defaultLimit;
            }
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

        $router->get('/api/posts', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $controller = new PublicBlogController(
                $this->postService($pdo),
                new CategoryRepository($pdo),
                new TagRepository($pdo),
                new PostQueryValidator(),
            );
            return $controller->posts($request, $requestId);
        });

        $router->get('/api/posts/{slug}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $controller = new PublicBlogController(
                $this->postService($pdo),
                new CategoryRepository($pdo),
                new TagRepository($pdo),
                new PostQueryValidator(),
            );
            return $controller->post($request, $requestId, $params);
        });

        $router->get('/api/categories', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $controller = new PublicBlogController(
                $this->postService($pdo),
                new CategoryRepository($pdo),
                new TagRepository($pdo),
                new PostQueryValidator(),
            );
            return $controller->categories($request, $requestId);
        });

        $router->get('/api/tags', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $controller = new PublicBlogController(
                $this->postService($pdo),
                new CategoryRepository($pdo),
                new TagRepository($pdo),
                new PostQueryValidator(),
            );
            return $controller->tags($request, $requestId);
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

            return (new AdminDashboardController(new ContactRepository($pdo), new PostRepository($pdo)))
                ->handle($request, $requestId);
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

        $router->get('/media/{token}/{variant}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            return (new PublicMediaController(new MediaRepository($pdo), new MediaStorage($this->config)))
                ->show($request, $requestId, $params);
        });

        $router->get('/api/admin/media', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminMediaController($this->mediaService($pdo), new MediaQueryValidator(), new MediaMetadataValidator()))
                ->index($request, $requestId);
        });

        $router->post('/api/admin/media', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminMediaController($this->mediaService($pdo), new MediaQueryValidator(), new MediaMetadataValidator()))
                ->store($request, $requestId);
        });

        $router->get('/api/admin/media/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminMediaController($this->mediaService($pdo), new MediaQueryValidator(), new MediaMetadataValidator()))
                ->show($request, $requestId, $params);
        });

        $router->patch('/api/admin/media/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminMediaController($this->mediaService($pdo), new MediaQueryValidator(), new MediaMetadataValidator()))
                ->update($request, $requestId, $params);
        });

        $router->delete('/api/admin/media/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminMediaController($this->mediaService($pdo), new MediaQueryValidator(), new MediaMetadataValidator()))
                ->destroy($request, $requestId, $params);
        });

        $router->get('/api/admin/posts', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->index($request, $requestId);
        });

        $router->post('/api/admin/posts', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->store($request, $requestId);
        });

        $router->get('/api/admin/posts/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->show($request, $requestId, $params);
        });

        $router->put('/api/admin/posts/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->update($request, $requestId, $params);
        });

        $router->patch('/api/admin/posts/{id}/status', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->status($request, $requestId, $params);
        });

        $router->get('/api/admin/posts/{id}/preview', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminPostController($this->postService($pdo), new PostQueryValidator()))
                ->preview($request, $requestId, $params);
        });

        $router->get('/api/admin/categories', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminCategoryController(new CategoryRepository($pdo), new TaxonomyValidator()))
                ->index($request, $requestId);
        });

        $router->post('/api/admin/categories', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminCategoryController(new CategoryRepository($pdo), new TaxonomyValidator()))
                ->store($request, $requestId);
        });

        $router->put('/api/admin/categories/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminCategoryController(new CategoryRepository($pdo), new TaxonomyValidator()))
                ->update($request, $requestId, $params);
        });

        $router->delete('/api/admin/categories/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminCategoryController(new CategoryRepository($pdo), new TaxonomyValidator()))
                ->destroy($request, $requestId, $params);
        });

        $router->get('/api/admin/tags', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $this->requireAdmin($request, $pdo);

            return (new AdminTagController(new TagRepository($pdo), new TaxonomyValidator()))
                ->index($request, $requestId);
        });

        $router->post('/api/admin/tags', function (Request $request, string $requestId): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminTagController(new TagRepository($pdo), new TaxonomyValidator()))
                ->store($request, $requestId);
        });

        $router->put('/api/admin/tags/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminTagController(new TagRepository($pdo), new TaxonomyValidator()))
                ->update($request, $requestId, $params);
        });

        $router->delete('/api/admin/tags/{id}', function (Request $request, string $requestId, array $params = []): Response {
            $pdo = $this->database->connection();
            $session = $this->session();
            $this->requireAdmin($request, $pdo, $session);
            (new CsrfMiddleware($session))->handle($request);

            return (new AdminTagController(new TagRepository($pdo), new TaxonomyValidator()))
                ->destroy($request, $requestId, $params);
        });

        return $router;
    }

    private function requestLimitForGlobals(int $defaultLimit, int $postLimit, int $mediaLimit): int
    {
        $uri = (string) ($_SERVER['REQUEST_URI'] ?? '');
        $path = parse_url($uri, PHP_URL_PATH);
        if (is_string($path) && $path === '/api/admin/media') {
            return $mediaLimit;
        }
        if (is_string($path) && str_starts_with($path, '/api/admin/posts')) {
            return $postLimit;
        }
        return $defaultLimit;
    }

    private function mediaService(PDO $pdo): MediaService
    {
        return new MediaService(
            new MediaRepository($pdo),
            new MediaStorage($this->config),
            new ImageProcessor($this->config),
            new PostRepository($pdo),
            $this->config,
        );
    }

    private function postService(PDO $pdo): PostService
    {
        return new PostService(
            new PostRepository($pdo),
            new CategoryRepository($pdo),
            new TagRepository($pdo),
            new PostValidator(new EditorContentValidator()),
        );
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
