<?php

declare(strict_types=1);

namespace App\Core;

final class Router
{
    /** @var array<string, array<string, callable(Request, string): Response>> */
    private array $routes = [];

    /**
     * @param callable(Request, string): Response $handler
     */
    public function add(string $method, string $path, callable $handler): void
    {
        $normalizedMethod = strtoupper($method);
        $normalizedPath = $path === '/' ? '/' : rtrim($path, '/');
        $this->routes[$normalizedPath][$normalizedMethod] = $handler;
    }

    /**
     * @param callable(Request, string): Response $handler
     */
    public function get(string $path, callable $handler): void
    {
        $this->add('GET', $path, $handler);
    }

    /**
     * @param callable(Request, string): Response $handler
     */
    public function post(string $path, callable $handler): void
    {
        $this->add('POST', $path, $handler);
    }

    public function dispatch(Request $request, string $requestId): Response
    {
        $path = $request->path();
        if (!isset($this->routes[$path])) {
            throw new HttpException(404, 'not_found', 'The requested endpoint was not found.');
        }

        $method = $request->method();
        if (!isset($this->routes[$path][$method])) {
            $allowed = array_keys($this->routes[$path]);
            sort($allowed);
            throw new HttpException(405, 'method_not_allowed', 'Method not allowed.', ['Allow' => implode(', ', $allowed)]);
        }

        $response = ($this->routes[$path][$method])($request, $requestId);
        if (!$response instanceof Response) {
            throw new \RuntimeException('Route handler returned an invalid response.');
        }

        return $response;
    }
}
