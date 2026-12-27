<?php

declare(strict_types=1);

namespace Tests\Integration;

use App\Core\Application;
use App\Core\Request;
use App\Core\Response;
use PHPUnit\Framework\TestCase;
use Tests\Support\TestDatabase;

final class SiteSettingsApiTest extends TestCase
{
    protected function setUp(): void
    {
        TestDatabase::resetSession();
    }

    public function testPublicProfileAndSettingsExposeOnlyAllowlistedFields(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);

        $profile = $app->handle(Request::create('GET', '/api/profile/public'));
        $this->assertSame(200, $profile->status());
        $data = $profile->jsonData()['data']['profile'] ?? [];
        $this->assertSame('Mohammad Mesgarzadeh', $data['fullName'] ?? null);
        $this->assertSame('Frontend Developer', $data['professionalTitle'] ?? null);
        $this->assertArrayHasKey('socialLinks', $data);
        $this->assertStringNotContainsString('admin@example.test', $profile->body());
        $this->assertStringNotContainsString('password', $profile->body());
        $this->assertArrayNotHasKey('avatarMediaId', $data);
        $this->assertArrayNotHasKey('updatedAt', $data);

        $settings = $app->handle(Request::create('GET', '/api/settings/public'));
        $this->assertSame(200, $settings->status());
        $settingsData = $settings->jsonData()['data'] ?? [];
        $this->assertSame('Mohammad Mesgarzadeh', $settingsData['identity']['websiteName'] ?? null);
        $this->assertSame('summary_large_image', $settingsData['seo']['twitterCard'] ?? null);
        $this->assertTrue($settingsData['seo']['indexable'] ?? null);
        $this->assertArrayNotHasKey('logoMediaId', $settingsData['identity'] ?? []);
        $this->assertArrayNotHasKey('ogImageMediaId', $settingsData['seo'] ?? []);
        $this->assertStringNotContainsString('password_hash', $settings->body());
    }

    public function testAdminProfileAndSettingsRequireAuthAndCsrfAndValidateInput(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/profile'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/settings'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/settings/seo'))->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/admin/account'))->status());

        TestDatabase::loginAdmin($app);
        $noCsrf = $app->handle(TestDatabase::jsonRequest('PUT', '/api/admin/profile', ['fullName' => 'Changed']));
        $this->assertSame(403, $noCsrf->status());

        $invalid = $this->admin($app, 'PUT', '/api/admin/profile', [
            'fullName' => 'A',
            'professionalTitle' => '',
            'shortBio' => '',
            'publicEmail' => 'not-an-email',
            'resumeUrl' => 'javascript:alert(1)',
            'socialLinks' => [['platform' => 'github', 'label' => 'GitHub', 'url' => 'javascript:alert(1)']],
            'unknownField' => true,
        ]);
        $this->assertSame(422, $invalid->status());
        $fields = $invalid->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('_form', $fields);

        $invalidSocial = $this->admin($app, 'PUT', '/api/admin/profile', [
            'fullName' => 'Valid Name',
            'professionalTitle' => 'Frontend Developer',
            'shortBio' => 'Short bio',
            'publicEmail' => 'not-an-email',
            'resumeUrl' => 'javascript:alert(1)',
            'socialLinks' => [['platform' => 'github', 'label' => 'GitHub', 'url' => 'javascript:alert(1)']],
        ]);
        $this->assertSame(422, $invalidSocial->status());
        $socialFields = $invalidSocial->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('publicEmail', $socialFields);
        $this->assertArrayHasKey('resumeUrl', $socialFields);
        $this->assertArrayHasKey('socialLinks', $socialFields);

        $valid = $this->admin($app, 'PUT', '/api/admin/profile', [
            'fullName' => 'Mohammad Mesgarzadeh',
            'professionalTitle' => 'Frontend Developer',
            'shortBio' => 'Updated short biography.',
            'biography' => 'Updated detailed biography.',
            'location' => 'Tehran, Iran',
            'publicEmail' => 'public@example.test',
            'resumeUrl' => 'https://example.test/resume.pdf',
            'socialLinks' => [['platform' => 'github', 'label' => 'GitHub', 'url' => 'https://github.com/mohammad-mesgarzadeh']],
        ]);
        $this->assertSame(200, $valid->status(), $valid->body());
        $this->assertSame('Updated short biography.', $valid->jsonData()['data']['profile']['shortBio'] ?? null);
        $this->assertSame('public@example.test', $app->handle(Request::create('GET', '/api/profile/public'))->jsonData()['data']['profile']['publicEmail'] ?? null);

        $badIdentity = $this->admin($app, 'PUT', '/api/admin/settings', [
            'websiteName' => 'Portfolio',
            'websiteDescription' => 'Description',
            'publicContactEmail' => 'bad-email',
            'footerLinks' => [['label' => 'Bad', 'url' => 'javascript:alert(1)']],
        ]);
        $this->assertSame(422, $badIdentity->status());
        $unknownIdentity = $this->admin($app, 'PUT', '/api/admin/settings', [
            'websiteName' => 'Portfolio',
            'websiteDescription' => 'Description',
            'executableCss' => 'body{display:none}',
        ]);
        $this->assertSame(422, $unknownIdentity->status());

        $identity = $this->admin($app, 'PUT', '/api/admin/settings', [
            'websiteName' => 'MM Portfolio',
            'websiteDescription' => 'Updated website description',
            'footerDescription' => 'Updated footer description',
            'footerLinks' => [['label' => 'Projects', 'url' => '/projects']],
            'copyrightText' => '© MM',
            'publicContactEmail' => 'hello@example.test',
            'socialLinks' => [['platform' => 'linkedin', 'label' => 'LinkedIn', 'url' => 'https://linkedin.com/in/test']],
        ]);
        $this->assertSame(200, $identity->status(), $identity->body());
        $this->assertSame('MM Portfolio', $identity->jsonData()['data']['identity']['websiteName'] ?? null);
        $publicSettings = $app->handle(Request::create('GET', '/api/settings/public'))->jsonData()['data'] ?? [];
        $this->assertSame('hello@example.test', $publicSettings['identity']['publicContactEmail'] ?? null);
        $this->assertSame('linkedin', $publicSettings['socialLinks'][0]['platform'] ?? null);
        $this->assertArrayNotHasKey('logoMediaId', $publicSettings['identity'] ?? []);
    }

    public function testSeoValidationAndPublicDefaults(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app);

        $invalid = $this->admin($app, 'PUT', '/api/admin/settings/seo', [
            'defaultTitle' => '',
            'defaultDescription' => '',
            'twitterCard' => 'giant',
            'canonicalOrigin' => 'ftp://bad.example',
            'indexable' => 'maybe',
        ]);
        $this->assertSame(422, $invalid->status());
        $fields = $invalid->jsonData()['error']['fields'] ?? [];
        $this->assertArrayHasKey('defaultTitle', $fields);
        $this->assertArrayHasKey('defaultDescription', $fields);
        $this->assertArrayHasKey('twitterCard', $fields);
        $this->assertArrayHasKey('canonicalOrigin', $fields);
        $this->assertArrayHasKey('indexable', $fields);

        $valid = $this->admin($app, 'PUT', '/api/admin/settings/seo', [
            'defaultTitle' => 'Portfolio — Custom Title',
            'defaultDescription' => 'Custom description for search engines.',
            'ogSiteName' => 'MM Studio',
            'twitterCard' => 'summary',
            'canonicalOrigin' => 'https://portfolio.example.test/base/',
            'indexable' => false,
        ]);
        $this->assertSame(200, $valid->status(), $valid->body());
        $seo = $valid->jsonData()['data']['seo'] ?? [];
        $this->assertSame('Portfolio — Custom Title', $seo['defaultTitle'] ?? null);
        $this->assertSame('https://portfolio.example.test/base', $seo['canonicalOrigin'] ?? null);
        $this->assertFalse($seo['indexable'] ?? null);

        $public = $app->handle(Request::create('GET', '/api/settings/public'))->jsonData()['data']['seo'] ?? [];
        $this->assertSame('summary', $public['twitterCard'] ?? null);
        $this->assertFalse($public['indexable'] ?? null);
        $this->assertArrayNotHasKey('ogImageMediaId', $public);
    }

    public function testAccountPasswordChangeAndSessionVersionRevocation(): void
    {
        $pdo = TestDatabase::pdo();
        TestDatabase::createAdmin($pdo, ['password' => 'OldPassword123!']);
        $app = TestDatabase::app($pdo);
        TestDatabase::loginAdmin($app, 'admin@example.test', 'OldPassword123!');

        $account = $app->handle(Request::create('GET', '/api/admin/account'));
        $this->assertSame(200, $account->status());
        $this->assertSame('admin@example.test', $account->jsonData()['data']['admin']['email'] ?? null);
        $this->assertArrayHasKey('session', $account->jsonData()['data'] ?? []);
        $this->assertStringNotContainsString('password_hash', $account->body());

        $wrong = $this->admin($app, 'POST', '/api/admin/account/password', [
            'currentPassword' => 'WrongPassword!',
            'newPassword' => 'NewPassword456!',
            'confirmPassword' => 'NewPassword456!',
        ]);
        $this->assertSame(422, $wrong->status());
        $this->assertArrayHasKey('currentPassword', $wrong->jsonData()['error']['fields'] ?? []);

        $weak = $this->admin($app, 'POST', '/api/admin/account/password', [
            'currentPassword' => 'OldPassword123!',
            'newPassword' => 'short',
            'confirmPassword' => 'short',
        ]);
        $this->assertSame(422, $weak->status());

        $same = $this->admin($app, 'POST', '/api/admin/account/password', [
            'currentPassword' => 'OldPassword123!',
            'newPassword' => 'OldPassword123!',
            'confirmPassword' => 'OldPassword123!',
        ]);
        $this->assertSame(422, $same->status());

        $mismatch = $this->admin($app, 'POST', '/api/admin/account/password', [
            'currentPassword' => 'OldPassword123!',
            'newPassword' => 'NewPassword456!',
            'confirmPassword' => 'OtherPassword456!',
        ]);
        $this->assertSame(422, $mismatch->status());

        $changed = $this->admin($app, 'POST', '/api/admin/account/password', [
            'currentPassword' => 'OldPassword123!',
            'newPassword' => 'NewPassword456!',
            'confirmPassword' => 'NewPassword456!',
        ]);
        $this->assertSame(200, $changed->status(), $changed->body());
        $this->assertSame(200, $app->handle(Request::create('GET', '/api/auth/me'))->status());
        $hash = (string) $pdo->query("SELECT password_hash FROM administrators WHERE email = 'admin@example.test'")->fetchColumn();
        $this->assertTrue(password_verify('NewPassword456!', $hash));
        $this->assertSame(2, (int) $pdo->query("SELECT auth_version FROM administrators WHERE email = 'admin@example.test'")->fetchColumn());

        // Simulate an older session carrying the previous auth version.
        $_SESSION['admin_auth_version'] = 1;
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());

        // A fresh login with the new password works and can revoke other sessions.
        TestDatabase::resetSession();
        TestDatabase::loginAdmin($app, 'admin@example.test', 'NewPassword456!');
        $revoked = $this->admin($app, 'POST', '/api/admin/account/sessions/revoke', []);
        $this->assertSame(200, $revoked->status(), $revoked->body());
        $this->assertSame(3, (int) $pdo->query("SELECT auth_version FROM administrators WHERE email = 'admin@example.test'")->fetchColumn());
        $this->assertSame(200, $app->handle(Request::create('GET', '/api/auth/me'))->status());
        $_SESSION['admin_auth_version'] = 2;
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());

        $logout = $this->admin($app, 'POST', '/api/auth/logout', []);
        $this->assertSame(200, $logout->status());
        $this->assertSame(401, $app->handle(Request::create('GET', '/api/auth/me'))->status());
    }

    /**
     * @param array<string, mixed> $payload
     */
    private function admin(Application $app, string $method, string $path, array $payload): Response
    {
        $token = TestDatabase::csrfToken($app);
        return $app->handle(TestDatabase::jsonRequest($method, $path, $payload, '127.0.0.1', ['X-CSRF-Token' => $token]));
    }
}
