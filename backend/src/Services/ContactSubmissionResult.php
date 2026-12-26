<?php

declare(strict_types=1);

namespace App\Services;

final class ContactSubmissionResult
{
    public function __construct(
        public readonly bool $stored,
        public readonly ?int $id,
    ) {
    }
}
