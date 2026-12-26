<?php

declare(strict_types=1);

namespace App\Validators;

use App\Core\Exceptions\ValidationException;

final class ContactValidator
{
    private const ALLOWED_FIELDS = ['name', 'email', 'subject', 'service', 'budget', 'message', 'website'];

    /**
     * @param list<string> $allowedServices
     */
    public function __construct(private readonly array $allowedServices)
    {
    }

    /**
     * @param array<string, mixed> $payload
     */
    public function hasHoneypotValue(array $payload): bool
    {
        return isset($payload['website']) && is_string($payload['website']) && trim($payload['website']) !== '';
    }

    /**
     * @param array<string, mixed> $payload
     * @return array{name: string, email: string, subject: string, service: string, budget: ?string, message: string}
     */
    public function validate(array $payload): array
    {
        $errors = [];

        foreach (array_keys($payload) as $key) {
            if (!in_array((string) $key, self::ALLOWED_FIELDS, true)) {
                $errors['_form'] = 'The request contains an unexpected field.';
                break;
            }
        }

        $name = $this->singleLine($this->textField($payload, 'name', $errors));
        if (!isset($errors['name'])) {
            $length = $this->length($name);
            if ($length === 0) {
                $errors['name'] = 'Please enter your name.';
            } elseif ($length < 2 || $length > 120) {
                $errors['name'] = 'Name must be between 2 and 120 characters.';
            }
        }

        $email = $this->singleLine($this->textField($payload, 'email', $errors));
        if (!isset($errors['email'])) {
            if ($email === '') {
                $errors['email'] = 'Please enter your email address.';
            } elseif ($this->length($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
                $errors['email'] = 'Please enter a valid email address.';
            }
        }

        $subject = $this->singleLine($this->textField($payload, 'subject', $errors));
        if (!isset($errors['subject'])) {
            $length = $this->length($subject);
            if ($length === 0) {
                $errors['subject'] = 'Please enter a subject.';
            } elseif ($length < 3 || $length > 200) {
                $errors['subject'] = 'Subject must be between 3 and 200 characters.';
            }
        }

        $service = $this->singleLine($this->textField($payload, 'service', $errors));
        if (!isset($errors['service'])) {
            if ($service === '') {
                $errors['service'] = 'Please select a service.';
            } elseif (!in_array($service, $this->allowedServices, true)) {
                $errors['service'] = 'Please select a valid service.';
            }
        }

        $budget = $this->singleLine($this->textField($payload, 'budget', $errors));
        if (!isset($errors['budget']) && $budget !== '' && $this->length($budget) > 120) {
            $errors['budget'] = 'Budget notes must be 120 characters or fewer.';
        }
        $normalizedBudget = $budget === '' ? null : $budget;

        $rawMessage = $this->textField($payload, 'message', $errors);
        $message = $this->multiline($rawMessage);
        if (!isset($errors['message'])) {
            $length = $this->length($message);
            if ($length === 0) {
                $errors['message'] = 'Please enter a message.';
            } elseif ($length < 10) {
                $errors['message'] = 'Message must be at least 10 characters.';
            } elseif ($length > 5000) {
                $errors['message'] = 'Message must be 5000 characters or fewer.';
            }
        }

        if (array_key_exists('website', $payload) && $payload['website'] !== null && !is_string($payload['website'])) {
            $errors['website'] = 'Invalid value.';
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        /** @var array{name: string, email: string, subject: string, service: string, budget: ?string, message: string} $normalized */
        $normalized = [
            'name' => $name,
            'email' => $email,
            'subject' => $subject,
            'service' => $service,
            'budget' => $normalizedBudget,
            'message' => $message,
        ];

        return $normalized;
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function textField(array $payload, string $key, array &$errors): string
    {
        if (!array_key_exists($key, $payload) || $payload[$key] === null) {
            return '';
        }
        if (!is_string($payload[$key])) {
            $errors[$key] = 'This field must be text.';
            return '';
        }
        if (preg_match('//u', $payload[$key]) !== 1) {
            $errors[$key] = 'This field must contain valid UTF-8 text.';
            return '';
        }

        return $payload[$key];
    }

    private function singleLine(string $value): string
    {
        $normalized = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $value);
        if ($normalized === null) {
            $normalized = $value;
        }
        $collapsed = preg_replace('/\s{2,}/u', ' ', $normalized);
        if ($collapsed !== null) {
            $normalized = $collapsed;
        }

        return trim($normalized);
    }

    private function multiline(string $value): string
    {
        $normalized = str_replace(["\r\n", "\r"], "\n", $value);
        $cleaned = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $normalized);
        if ($cleaned !== null) {
            $normalized = $cleaned;
        }

        return trim($normalized);
    }

    private function length(string $value): int
    {
        return mb_strlen($value, 'UTF-8');
    }
}
