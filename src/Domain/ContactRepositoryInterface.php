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

    public function findById(int $id): ?Contact;

    public function update(
        int $id,
        string $name,
        string $email,
        ?string $phone
    ): ?Contact;

    public function delete(int $id): bool;

    public function existsByEmail(string $email, ?int $excludeId = null): bool;

    public function existsByPhone(string $phone, ?int $excludeId = null): bool;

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
