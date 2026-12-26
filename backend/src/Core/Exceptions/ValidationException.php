<?php

declare(strict_types=1);

namespace App\Core\Exceptions;

use App\Core\HttpException;

final class ValidationException extends HttpException
{
    /**
     * @param array<string, string> $fields
     */
    public function __construct(array $fields)
    {
        parent::__construct(422, 'validation_failed', 'Please correct the highlighted fields.', [], $fields);
    }
}
