<?php

declare(strict_types=1);

namespace App\Domain;

interface ContactRepositoryInterface
{
    public function create(
        string $name,
        string $email,
        ?string $phone
    ): Contact;

    public function existsByEmail(string $email): bool;

    public function existsByPhone(string $phone): bool;

    /**
     * @return list<Contact>
     */
    public function findAll(
        int $limit,
        int $offset,
        string $search = ''
    ): array;

    public function count(string $search = ''): int;
}