-- Media library metadata. Binary image data lives in backend/storage/media, never in MySQL.
CREATE TABLE IF NOT EXISTS media (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    public_token VARCHAR(40) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_key VARCHAR(64) NOT NULL,
    mime_type VARCHAR(32) NOT NULL,
    file_extension VARCHAR(10) NOT NULL,
    file_size INT UNSIGNED NOT NULL,
    width INT UNSIGNED NOT NULL,
    height INT UNSIGNED NOT NULL,
    alt_text VARCHAR(300) DEFAULT NULL,
    caption VARCHAR(500) DEFAULT NULL,
    checksum CHAR(64) NOT NULL,
    variants_json JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_media_public_token (public_token),
    UNIQUE KEY uq_media_storage_key (storage_key),
    KEY idx_media_mime_type (mime_type),
    KEY idx_media_created_at (created_at),
    KEY idx_media_filename (original_filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
