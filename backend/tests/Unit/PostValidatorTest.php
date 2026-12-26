<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Core\Exceptions\ValidationException;
use App\Validators\EditorContentValidator;
use App\Validators\PostValidator;
use PHPUnit\Framework\TestCase;

final class PostValidatorTest extends TestCase
{
    private PostValidator $validator;

    protected function setUp(): void
    {
        $this->validator = new PostValidator(new EditorContentValidator());
    }

    public function testValidPayloadIsNormalized(): void
    {
        $data = $this->validator->validate([
            'title' => '  Hello World  ',
            'slug' => 'hello-world',
            'excerpt' => '  Short summary  ',
            'content' => $this->paragraph('Some body'),
            'coverImageUrl' => 'https://example.com/cover.png',
            'categoryId' => '3',
            'tagIds' => [1, '2', 1],
            'isFeatured' => true,
            'metaTitle' => '  Meta title  ',
            'metaDescription' => '  Meta description  ',
            'status' => 'published',
        ]);

        $this->assertSame('Hello World', $data['title']);
        $this->assertSame('hello-world', $data['slug']);
        $this->assertSame('Short summary', $data['excerpt']);
        $this->assertSame(3, $data['category_id']);
        $this->assertSame([1, 2], $data['tag_ids']);
        $this->assertTrue($data['is_featured']);
        $this->assertSame('Meta title', $data['meta_title']);
        $this->assertSame('Meta description', $data['meta_description']);
        $this->assertSame('published', $data['status']);
    }

    public function testMissingTitleSlugAndContentAreRejected(): void
    {
        try {
            $this->validator->validate([]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $fields = $exception->fields();
            $this->assertArrayHasKey('title', $fields);
            $this->assertArrayHasKey('slug', $fields);
            $this->assertArrayHasKey('content', $fields);
        }
    }

    public function testSlugFormatIsValidated(): void
    {
        foreach (['Hello World', 'a--b', '-leading', 'trailing-', 'bad/slug'] as $slug) {
            try {
                $this->validator->validate([
                    'title' => 'Title',
                    'slug' => $slug,
                    'content' => $this->paragraph('Body'),
                ]);
                $this->fail('Expected slug to be rejected: ' . $slug);
            } catch (ValidationException $exception) {
                $this->assertArrayHasKey('slug', $exception->fields());
            }
        }
    }

    public function testUnsafeCoverImageUrlIsRejected(): void
    {
        try {
            $this->validator->validate([
                'title' => 'Title',
                'slug' => 'title',
                'content' => $this->paragraph('Body'),
                'coverImageUrl' => 'javascript:alert(1)',
            ]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('coverImageUrl', $exception->fields());
        }
    }

    public function testInvalidStatusIsRejected(): void
    {
        try {
            $this->validator->validate([
                'title' => 'Title',
                'slug' => 'title',
                'content' => $this->paragraph('Body'),
                'status' => 'scheduled',
            ]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('status', $exception->fields());
        }
    }

    public function testUnsupportedEditorNodesAreRejected(): void
    {
        foreach (['script', 'iframe', 'rawHtml'] as $type) {
            try {
                $this->validator->validate([
                    'title' => 'Title',
                    'slug' => 'title',
                    'content' => [
                        'type' => 'doc',
                        'content' => [['type' => $type, 'attrs' => ['src' => 'x']]],
                    ],
                ]);
                $this->fail('Expected node to be rejected: ' . $type);
            } catch (ValidationException $exception) {
                $this->assertArrayHasKey('content', $exception->fields());
            }
        }
    }

    public function testUnsafeLinkMarksAreRejected(): void
    {
        try {
            $this->validator->validate([
                'title' => 'Title',
                'slug' => 'title',
                'content' => [
                    'type' => 'doc',
                    'content' => [[
                        'type' => 'paragraph',
                        'content' => [[
                            'type' => 'text',
                            'text' => 'Click me',
                            'marks' => [['type' => 'link', 'attrs' => ['href' => 'javascript:alert(1)']]],
                        ]],
                    ]],
                ],
            ]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('content', $exception->fields());
        }
    }

    public function testSafeLinkMarksAreNormalized(): void
    {
        $data = $this->validator->validate([
            'title' => 'Title',
            'slug' => 'title',
            'content' => [
                'type' => 'doc',
                'content' => [[
                    'type' => 'paragraph',
                    'content' => [[
                        'type' => 'text',
                        'text' => 'Docs',
                        'marks' => [['type' => 'link', 'attrs' => ['href' => 'https://example.com/docs']]],
                    ]],
                ]],
            ],
        ]);

        $mark = $data['content']['content'][0]['content'][0]['marks'][0];
        $this->assertSame('link', $mark['type']);
        $this->assertSame('https://example.com/docs', $mark['attrs']['href']);
        $this->assertSame('_blank', $mark['attrs']['target']);
        $this->assertSame('noopener noreferrer nofollow', $mark['attrs']['rel']);
    }

    public function testEmptyDocumentIsRejected(): void
    {
        try {
            $this->validator->validate([
                'title' => 'Title',
                'slug' => 'title',
                'content' => ['type' => 'doc', 'content' => []],
            ]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('content', $exception->fields());
        }
    }

    public function testHeadingLevelsOutsideSupportedRangeAreRejected(): void
    {
        try {
            $this->validator->validate([
                'title' => 'Title',
                'slug' => 'title',
                'content' => [
                    'type' => 'doc',
                    'content' => [[
                        'type' => 'heading',
                        'attrs' => ['level' => 4],
                        'content' => [['type' => 'text', 'text' => 'Too deep']],
                    ]],
                ],
            ]);
            $this->fail('Expected validation exception.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('content', $exception->fields());
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function paragraph(string $text): array
    {
        return [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => $text]],
            ]],
        ];
    }
}
