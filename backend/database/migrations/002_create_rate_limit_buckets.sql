-- Database-backed fixed-window rate limiting compatible with shared hosting.
CREATE TABLE IF NOT EXISTS rate_limit_buckets (
    rate_key CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    window_started_at INT UNSIGNED NOT NULL,
    attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (rate_key),
    KEY idx_rate_limit_window_started (window_started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
