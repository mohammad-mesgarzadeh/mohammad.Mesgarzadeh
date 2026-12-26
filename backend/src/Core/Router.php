<?php

declare(strict_types=1);

namespace App\Core;

final class Router
{
    /** @var list<array{method: string, regex: string, params: list<string>, handler: callable}> */
    private array $routes = [];

    /**
     * @param callable(Request, string, array<string, string>): Response $handler
     */
    public function add(string $method, string $path, callable $handler): void
    {
        $normalized = $this->normalize($path);
        $params = [];
        $segments = explode('/', $normalized);

        foreach ($segments as $index => $segment) {
            if (preg_match('/^\{([A-Za-z_][A-Za-z0-9_]*)\}$/', $segment, $matches) === 1) {
                $params[] = $matches[1];
                $segments[$index] = '([^/]+)';
            } else {
                $segments[$index] = preg_quote($segment, '#');
            }
        }

        $this->routes[] = [
            'method' => strtoupper($method),
            'regex' => '#^' . implode('/', $segments) . '$#',
            'params' => $params,
            'handler' => $handler,
        ];
    }

    /**
     * @param callable(Request, string, array<string, string>): Response $handler
     */
    public function get(string $path, callable $handler): void
    {
        $this->add('GET', $path, $handler);
    }

    /**
     * @param callable(Request, string, array<string, string>): Response $handler
     */
    public function post(string $path, callable $handler): void
    {
        $this->add('POST', $path, $handler);
    }

    /**
     * @param callable(Request, string, array<string, string>): Response $handler
     */
    public function patch(string $path, callable $handler): void
    {
        $this->add('PATCH', $path, $handler);
    }

    public function dispatch(Request $request, string $requestId): Response
    {
        $path = $this->normalize($request->path());
        $method = $request->method();
        $allowed = [];
        $pathMatched = false;

        foreach ($this->routes as $route) {
            if (preg_match($route['regex'], $path, $matches) !== 1) {
                continue;
            }
            $pathMatched = true;
            $allowed[] = $route['method'];
            if ($route['method'] !== $method) {
                continue;
            }

            $params = [];
            foreach ($route['params'] as $index => $name) {
                $params[$name] = rawurldecode((string) ($matches[$index + 1] ?? ''));
            }

            $response = ($route['handler'])($request, $requestId, $params);
            if (!$response instanceof Response) {
                throw new \RuntimeException('Route handler returned an invalid response.');
            }

            return $response;
        }

        if (!$pathMatched) {
            throw new HttpException(404, 'not_found', 'The requested endpoint was not found.');
        }

        $allowed = array_values(array_unique($allowed));
        sort($allowed);
        throw new HttpException(405, 'method_not_allowed', 'Method not allowed.', ['Allow' => implode(', ', $allowed)]);
    }

    private function normalize(string $path): string
    {
        return $path === '/' ? '/' : rtrim($path, '/');
    }
}
