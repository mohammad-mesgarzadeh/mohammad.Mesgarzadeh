<?php

declare(strict_types=1);

namespace App\Support;

final class SiteDefaults
{
    /**
     * @return array<string, mixed>
     */
    public static function profile(): array
    {
        return [
            'fullName' => 'Mohammad Mesgarzadeh',
            'professionalTitle' => 'Frontend Developer',
            'shortBio' => 'I craft fast, pixel-perfect interfaces with modern web technologies, turning designs into precise, accessible digital experiences.',
            'biography' => 'As a Frontend Developer, I specialize in precise, optimized UI implementation. I use HTML, CSS, and JavaScript to deliver fast, interactive, and standards-compliant experiences. Pixel-perfect architecture, responsive design, and accessibility are my top priorities.',
            'location' => 'Iran',
            'avatarUrl' => 'profile/workspace.jfif',
            'publicEmail' => 'm_mesgarzade@yahoo.com',
            'resumeUrl' => 'https://raw.githubusercontent.com/mohammad-mesgarzadeh/mohammadMesgarzadeh/main/files/MyResume-40%5Bwww.cvbuilder.me%5D484.pdf',
            'avatarMediaId' => null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function identity(): array
    {
        return [
            'websiteName' => 'Mohammad Mesgarzadeh',
            'websiteDescription' => 'Mohammad Mesgarzadeh is a Frontend Developer building fast, pixel-perfect, accessible web interfaces with React, TypeScript, and Tailwind CSS. Explore selected projects, services, and get in touch.',
            'logoMediaId' => null,
            'logoUrl' => null,
            'faviconMediaId' => null,
            'faviconUrl' => '/favicon.svg',
            'footerDescription' => 'Frontend Developer based in Iran, crafting fast, pixel-perfect, accessible interfaces with modern web technologies.',
            'footerLinks' => [],
            'copyrightText' => null,
            'publicContactEmail' => 'm_mesgarzade@yahoo.com',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function seo(): array
    {
        return [
            'defaultTitle' => 'Mohammad Mesgarzadeh — Frontend Developer',
            'defaultDescription' => 'Mohammad Mesgarzadeh is a Frontend Developer building fast, pixel-perfect, accessible web interfaces with React, TypeScript, and Tailwind CSS. Explore selected projects, services, and get in touch.',
            'ogImageMediaId' => null,
            'ogImageUrl' => '/og-cover.png',
            'ogSiteName' => 'Mohammad Mesgarzadeh',
            'twitterCard' => 'summary_large_image',
            'canonicalOrigin' => 'https://mohammad-mesgarzadeh.github.io/mohammad.Mesgarzadeh',
            'indexable' => true,
        ];
    }

    /**
     * @return list<array{platform: string, label: string, url: string}>
     */
    public static function socialLinks(): array
    {
        return [
            ['platform' => 'github', 'label' => 'GitHub', 'url' => 'https://github.com/mohammad-mesgarzadeh'],
            ['platform' => 'linkedin', 'label' => 'LinkedIn', 'url' => 'https://www.linkedin.com/in/mohammad-mesgarzadeh-a5422837a/'],
            ['platform' => 'email', 'label' => 'Email', 'url' => 'mailto:m_mesgarzade@yahoo.com'],
        ];
    }
}
