<?php

declare(strict_types=1);

namespace App\Services;

use PDO;
use PDOException;
use RuntimeException;
use Throwable;

final class RateLimiter
{
    public function __construct(
        private readonly PDO $pdo,
        private readonly int $maxAttempts,
        private readonly int $windowSeconds,
    ) {
        if ($this->maxAttempts < 1 || $this->windowSeconds < 1) {
            throw new \InvalidArgumentException('Rate limit settings must be positive.');
        }
    }

    public function consume(string $key, ?int $now = null): RateLimitResult
    {
        $now ??= time();
        $windowCutoff = $now - $this->windowSeconds;
        $rateKey = hash('sha256', $key);
        $isMysql = $this->pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';

        for ($attempt = 0; $attempt < 3; $attempt++) {
            try {
                $this->pdo->beginTransaction();

                $cleanup = $this->pdo->prepare('DELETE FROM rate_limit_buckets WHERE window_started_at <= :cutoff');
                $cleanup->execute([':cutoff' => $windowCutoff]);

                $selectSql = 'SELECT window_started_at, attempts FROM rate_limit_buckets WHERE rate_key = :rate_key';
                if ($isMysql) {
                    $selectSql .= ' FOR UPDATE';
                }
                $select = $this->pdo->prepare($selectSql);
                $select->execute([':rate_key' => $rateKey]);
                $row = $select->fetch();

                if ($row === false) {
                    $insert = $this->pdo->prepare(
                        'INSERT INTO rate_limit_buckets (rate_key, window_started_at, attempts)
                         VALUES (:rate_key, :window_started_at, :attempts)',
                    );
                    $insert->execute([
                        ':rate_key' => $rateKey,
                        ':window_started_at' => $now,
                        ':attempts' => 1,
                    ]);
                    $this->pdo->commit();

                    return new RateLimitResult(true, max(0, $this->maxAttempts - 1), 0);
                }

                $windowStartedAt = (int) $row['window_started_at'];
                $attempts = (int) $row['attempts'];

                if ($windowStartedAt <= $windowCutoff) {
                    $newWindowStartedAt = $now;
                    $newAttempts = 1;
                } elseif ($attempts >= $this->maxAttempts) {
                    $this->pdo->commit();
                    $retryAfter = max(1, $windowStartedAt + $this->windowSeconds - $now);
                    return new RateLimitResult(false, 0, $retryAfter);
                } else {
                    $newWindowStartedAt = $windowStartedAt;
                    $newAttempts = $attempts + 1;
                }

                $update = $this->pdo->prepare(
                    'UPDATE rate_limit_buckets
                     SET window_started_at = :window_started_at, attempts = :attempts
                     WHERE rate_key = :rate_key',
                );
                $update->execute([
                    ':window_started_at' => $newWindowStartedAt,
                    ':attempts' => $newAttempts,
                    ':rate_key' => $rateKey,
                ]);
                $this->pdo->commit();

                return new RateLimitResult(true, max(0, $this->maxAttempts - $newAttempts), 0);
            } catch (PDOException $exception) {
                if ($this->pdo->inTransaction()) {
                    $this->pdo->rollBack();
                }
                $sqlState = (string) $exception->getCode();
                if ($attempt < 2 && in_array($sqlState, ['23000', '40001', '40P01'], true)) {
                    usleep(10000 * ($attempt + 1));
                    continue;
                }
                throw $exception;
            } catch (Throwable $exception) {
                if ($this->pdo->inTransaction()) {
                    $this->pdo->rollBack();
                }
                throw $exception;
            }
        }

        throw new RuntimeException('Unable to update the rate limit.');
    }
}
