<?php

declare(strict_types=1);

namespace App\Support;

/**
 * Centralized backend message localization for human-readable API messages.
 * Error codes and field identifiers stay stable and language-independent.
 */
final class Translator
{
    /** @var array<string, array<string, string>> */
    private const MESSAGES = [
        'Request body is too large.' => [
            'fa' => 'حجم بدنه درخواست بیش از حد مجاز است.',
        ],
        'The requested article was not found.' => [
            'fa' => 'مقاله درخواستی پیدا نشد.',
        ],
        'The requested project was not found.' => [
            'fa' => 'پروژه درخواستی پیدا نشد.',
        ],
        'The requested resource was not found.' => [
            'fa' => 'منبع درخواستی پیدا نشد.',
        ],
        'Something went wrong while processing your request. Please try again later.' => [
            'fa' => 'هنگام پردازش درخواست مشکلی پیش آمد. لطفاً بعداً دوباره تلاش کنید.',
        ],
        'Thanks — your inquiry has been received.' => [
            'fa' => 'متشکریم — پرسش شما دریافت شد.',
        ],
        'Requests must use application/json.' => [
            'fa' => 'درخواست‌ها باید از application/json استفاده کنند.',
        ],
        'The request body must contain valid JSON.' => [
            'fa' => 'بدنه درخواست باید JSON معتبر باشد.',
        ],
        'The JSON body must be an object.' => [
            'fa' => 'بدنه JSON باید یک شیء باشد.',
        ],
        'Authentication is required.' => [
            'fa' => 'احراز هویت لازم است.',
        ],
        'Invalid credentials.' => [
            'fa' => 'اطلاعات ورود نامعتبر است.',
        ],
        'Too many attempts. Please try again later.' => [
            'fa' => 'تلاش‌های بیش از حد. لطفاً بعداً دوباره تلاش کنید.',
        ],
        'This slug is already in use.' => [
            'fa' => 'این نامک قبلاً استفاده شده است.',
        ],
        'Selected category does not exist.' => [
            'fa' => 'دسته انتخاب‌شده وجود ندارد.',
        ],
        'Selected category is invalid.' => [
            'fa' => 'دسته انتخاب‌شده نامعتبر است.',
        ],
        'One or more selected tags do not exist.' => [
            'fa' => 'یک یا چند برچسب انتخاب‌شده وجود ندارند.',
        ],
        'Selected tags are invalid.' => [
            'fa' => 'برچسب‌های انتخاب‌شده نامعتبر هستند.',
        ],
        'Please enter a title.' => [
            'fa' => 'لطفاً عنوان را وارد کنید.',
        ],
        'Please enter a slug.' => [
            'fa' => 'لطفاً نامک را وارد کنید.',
        ],
        'Please enter a name.' => [
            'fa' => 'لطفاً نام را وارد کنید.',
        ],
        'Please enter a subject.' => [
            'fa' => 'لطفاً موضوع را وارد کنید.',
        ],
        'Please enter a message.' => [
            'fa' => 'لطفاً پیام را وارد کنید.',
        ],
        'Please enter your name.' => [
            'fa' => 'لطفاً نام خود را وارد کنید.',
        ],
        'Please enter your email address.' => [
            'fa' => 'لطفاً نشانی ایمیل خود را وارد کنید.',
        ],
        'Please enter a valid email address.' => [
            'fa' => 'لطفاً یک نشانی ایمیل معتبر وارد کنید.',
        ],
        'Please select a service.' => [
            'fa' => 'لطفاً یک خدمت انتخاب کنید.',
        ],
        'Please select a valid service.' => [
            'fa' => 'لطفاً یک خدمت معتبر انتخاب کنید.',
        ],
        'Name must be between 2 and 120 characters.' => [
            'fa' => 'نام باید بین ۲ تا ۱۲۰ کاراکتر باشد.',
        ],
        'Message must be at least 10 characters.' => [
            'fa' => 'پیام باید حداقل ۱۰ کاراکتر باشد.',
        ],
        'Message must be 5000 characters or fewer.' => [
            'fa' => 'پیام باید ۵۰۰۰ کاراکتر یا کمتر باشد.',
        ],
        'Budget notes must be 120 characters or fewer.' => [
            'fa' => 'توضیح بودجه باید ۱۲۰ کاراکتر یا کمتر باشد.',
        ],
        'Article content cannot be empty.' => [
            'fa' => 'محتوای مقاله نمی‌تواند خالی باشد.',
        ],
        'Excerpt must be 500 characters or fewer.' => [
            'fa' => 'خلاصه باید ۵۰۰ کاراکتر یا کمتر باشد.',
        ],
        'Description must be 500 characters or fewer.' => [
            'fa' => 'توضیحات باید ۵۰۰ کاراکتر یا کمتر باشد.',
        ],
        'Status must be draft, published, or archived.' => [
            'fa' => 'وضعیت باید پیش‌نویس، منتشرشده یا بایگانی‌شده باشد.',
        ],
        'Status is invalid.' => [
            'fa' => 'وضعیت نامعتبر است.',
        ],
    ];

    public static function translate(string $message, string $locale, array $replace = []): string
    {
        $locale = Locale::normalize($locale);
        if ($locale === Locale::DEFAULT) {
            return $message;
        }
        $translated = self::MESSAGES[$message][$locale] ?? $message;
        foreach ($replace as $key => $value) {
            $translated = str_replace(':' . $key, (string) $value, $translated);
        }
        return $translated;
    }

    /**
     * @param array<string, string> $fields
     * @return array<string, string>
     */
    public static function translateFields(array $fields, string $locale): array
    {
        $translated = [];
        foreach ($fields as $key => $message) {
            $translated[$key] = self::translate($message, $locale);
        }
        return $translated;
    }
}
