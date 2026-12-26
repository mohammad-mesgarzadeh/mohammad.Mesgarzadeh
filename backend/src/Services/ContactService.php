<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\ContactRepository;
use App\Support\Logger;
use App\Validators\ContactValidator;

final class ContactService
{
    public function __construct(
        private readonly ContactValidator $validator,
        private readonly ContactRepository $repository,
        private readonly ?Logger $logger = null,
    ) {
    }

    /**
     * @param array<string, mixed> $payload
     */
    public function submit(array $payload, string $requestId): ContactSubmissionResult
    {
        if ($this->validator->hasHoneypotValue($payload)) {
            $this->logger?->info('contact_honeypot_discarded', ['requestId' => $requestId]);
            return new ContactSubmissionResult(false, null);
        }

        $data = $this->validator->validate($payload);
        $id = $this->repository->create($data);
        $this->logger?->info('contact_inquiry_created', ['requestId' => $requestId, 'inquiryId' => $id]);

        return new ContactSubmissionResult(true, $id);
    }
}
