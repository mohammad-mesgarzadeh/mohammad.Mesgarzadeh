-- Bilingual content translations (Phase 11). English remains the source of truth
-- in the existing tables; Persian translations live in this strictly typed table.
-- entity_type is constrained by an ENUM and application-level integrity checks
-- validate that the referenced entity exists and that localized slugs stay unique.
CREATE TABLE IF NOT EXISTS content_translations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    entity_type ENUM(
        'post',
        'project',
        'service',
        'skill_category',
        'experience',
        'project_category',
        'category',
        'tag',
        'media',
        'profile',
        'settings'
    ) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    locale ENUM('en', 'fa') NOT NULL,
    status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
    slug VARCHAR(200) DEFAULT NULL,
    fields_json JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_content_translations_entity_locale (entity_type, entity_id, locale),
    UNIQUE KEY uq_content_translations_type_locale_slug (entity_type, locale, slug),
    KEY idx_content_translations_lookup (entity_type, locale, status),
    KEY idx_content_translations_slug (entity_type, locale, slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
