-- Profile, website settings, SEO settings, and session versioning for Phase 8.
CREATE TABLE IF NOT EXISTS site_profile (
    id TINYINT UNSIGNED NOT NULL,
    full_name VARCHAR(160) NOT NULL,
    professional_title VARCHAR(160) NOT NULL,
    short_bio VARCHAR(500) NOT NULL,
    biography TEXT NULL,
    location VARCHAR(160) DEFAULT NULL,
    avatar_media_id BIGINT UNSIGNED DEFAULT NULL,
    avatar_url VARCHAR(2048) DEFAULT NULL,
    public_email VARCHAR(254) DEFAULT NULL,
    resume_url VARCHAR(2048) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_site_profile_avatar_media (avatar_media_id),
    CONSTRAINT fk_site_profile_avatar_media FOREIGN KEY (avatar_media_id) REFERENCES media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO site_profile (id, full_name, professional_title, short_bio, biography, location, avatar_media_id, avatar_url, public_email, resume_url, created_at, updated_at)
VALUES (
    1,
    'Mohammad Mesgarzadeh',
    'Frontend Developer',
    'I craft fast, pixel-perfect interfaces with modern web technologies, turning designs into precise, accessible digital experiences.',
    'As a Frontend Developer, I specialize in precise, optimized UI implementation. I use HTML, CSS, and JavaScript to deliver fast, interactive, and standards-compliant experiences. Pixel-perfect architecture, responsive design, and accessibility are my top priorities.',
    'Iran',
    NULL,
    'profile/workspace.jfif',
    'm_mesgarzade@yahoo.com',
    'https://raw.githubusercontent.com/mohammad-mesgarzadeh/mohammadMesgarzadeh/main/files/MyResume-40%5Bwww.cvbuilder.me%5D484.pdf',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS site_settings (
    setting_key VARCHAR(100) NOT NULL,
    setting_value_json JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE administrators
    ADD COLUMN auth_version INT UNSIGNED NOT NULL DEFAULT 1 AFTER password_changed_at;
