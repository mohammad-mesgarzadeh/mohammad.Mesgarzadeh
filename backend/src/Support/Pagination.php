<?php

declare(strict_types=1);

namespace App\Support;

final class Pagination
{
    /**
     * @return array{page: int, perPage: int, total: int, totalPages: int, hasNextPage: bool, hasPreviousPage: bool}
     */
    public static function meta(int $page, int $perPage, int $total): array
    {
        $totalPages = $total > 0 ? (int) ceil($total / $perPage) : 1;

        return [
            'page' => $page,
            'perPage' => $perPage,
            'total' => $total,
            'totalPages' => $totalPages,
            'hasNextPage' => $page < $totalPages,
            'hasPreviousPage' => $page > 1,
        ];
    }
}
