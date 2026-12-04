<?php

declare(strict_types=1);

namespace App\Application\Validation;

use App\Domain\ContactRepositoryInterface;

final class ContactUniqueness
{
    /**
     * @return list<string>
     */
    public static function findConflicts(
        ContactRepositoryInterface $repository,
        string $email,
        ?string $phone,
        ?int $excludeId = null
    ): array {
        $duplicates = [];

        if ($repository->existsByEmail($email, $excludeId)) {
            $duplicates[] = 'email';
        }

        if ($phone !== null && $repository->existsByPhone($phone, $excludeId)) {
            $duplicates[] = 'phone';
        }

        return $duplicates;
    }
}
