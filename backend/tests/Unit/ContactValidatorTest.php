<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Exceptions\ValidationException;
use App\Validators\ContactValidator;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class ContactValidatorTest extends TestCase
{
    private function validator(): ContactValidator
    {
        return new ContactValidator([
            'website-development',
            'web-applications-dashboards',
            'ecommerce-interfaces',
        ]);
    }

    public function testValidPayloadIsNormalized(): void
    {
        $data = $this->validator()->validate(TestDatabase::validPayload());

        $this->assertSame('Ada Lovelace', $data['name']);
        $this->assertSame('ada@example.com', $data['email']);
        $this->assertSame('New portfolio website', $data['subject']);
        $this->assertSame('website-development', $data['service']);
        $this->assertSame('Flexible', $data['budget']);
        $this->assertSame("I would like to discuss a new portfolio website.\nSecond line.", $data['message']);
        $this->assertArrayNotHasKey('website', $data);
    }

    public function testOptionalBudgetBecomesNull(): void
    {
        $payload = TestDatabase::validPayload();
        unset($payload['budget']);

        $data = $this->validator()->validate($payload);

        $this->assertNull($data['budget']);
    }

    public function testMissingRequiredFieldsReturnFieldErrors(): void
    {
        try {
            $this->validator()->validate([]);
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(422, $exception->status());
            $this->assertSame('validation_failed', $exception->errorCode());
            $fields = $exception->fields();
            foreach (['name', 'email', 'subject', 'service', 'message'] as $field) {
                $this->assertArrayHasKey($field, $fields);
            }
            $this->assertArrayNotHasKey('budget', $fields);
        }
    }

    public function testInvalidEmailIsRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['email' => 'not-an-email']));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame('Please enter a valid email address.', $exception->fields()['email'] ?? null);
        }
    }

    public function testInvalidServiceIsRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['service' => 'made-up-service']));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame('Please select a valid service.', $exception->fields()['service'] ?? null);
        }
    }

    public function testOversizedBudgetAndShortSubjectAreRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['budget' => str_repeat('b', 121)]));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                'Budget notes must be 120 characters or fewer.',
                $exception->fields()['budget'] ?? null,
            );
        }

        try {
            $this->validator()->validate(TestDatabase::validPayload(['subject' => 'ab']));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                'Subject must be between 3 and 200 characters.',
                $exception->fields()['subject'] ?? null,
            );
        }
    }

    public function testOutOfRangeNameAndControlCharacterWhitespaceAreRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['name' => "A\n\t"]));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                'Name must be between 2 and 120 characters.',
                $exception->fields()['name'] ?? null,
            );
        }

        try {
            $this->validator()->validate(TestDatabase::validPayload(['name' => str_repeat('n', 121)]));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame(
                'Name must be between 2 and 120 characters.',
                $exception->fields()['name'] ?? null,
            );
        }
    }

    public function testOversizedMessageIsRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['message' => str_repeat('a', 5001)]));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame('Message must be 5000 characters or fewer.', $exception->fields()['message'] ?? null);
        }
    }

    public function testShortMessageIsRejected(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload(['message' => 'short']));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $this->assertSame('Message must be at least 10 characters.', $exception->fields()['message'] ?? null);
        }
    }

    public function testUnexpectedFieldsAndNonStringValuesAreRejectedSafely(): void
    {
        try {
            $this->validator()->validate(TestDatabase::validPayload([
                'name' => ['not', 'a', 'string'],
                'unexpected' => 'value',
            ]));
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $exception) {
            $fields = $exception->fields();
            $this->assertSame('This field must be text.', $fields['name'] ?? null);
            $this->assertArrayHasKey('_form', $fields);
        }
    }

    public function testHoneypotValueIsDetected(): void
    {
        $validator = $this->validator();

        $this->assertTrue($validator->hasHoneypotValue(TestDatabase::validPayload(['website' => 'https://spam.example'])));
        $this->assertFalse($validator->hasHoneypotValue(TestDatabase::validPayload(['website' => ''])));
        $this->assertFalse($validator->hasHoneypotValue(TestDatabase::validPayload()));
    }
}
