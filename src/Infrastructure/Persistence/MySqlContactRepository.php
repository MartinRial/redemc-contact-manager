<?php

declare(strict_types=1);

namespace App\Infrastructure\Persistence;

use App\Domain\Contact;
use App\Domain\ContactRepositoryInterface;
use DateTimeImmutable;
use DateTimeZone;
use PDO;
use RuntimeException;
use App\Domain\DuplicateContactException;
use PDOException;

final class MySqlContactRepository implements ContactRepositoryInterface
{
    public function __construct(
        private readonly PDO $pdo
    ) {
    }

    public function create(
        string $name,
        string $email,
        ?string $phone
    ): Contact {
        $sql = 'INSERT INTO contacts (name, email, phone)
                VALUES (:name, :email, :phone)';

        $statement = $this->pdo->prepare($sql);

      try {
    $statement->execute([
        'name' => $name,
        'email' => $email,
        'phone' => $phone,
    ]);
} catch (PDOException $exception) {
    if ((int) ($exception->errorInfo[1] ?? 0) === 1062) {
        throw new DuplicateContactException(
            previous: $exception
        );
    }

    throw $exception;
}

        $id = (int) $this->pdo->lastInsertId();

        return $this->findById($id);
    }

    public function existsByEmail(string $email): bool
    {
        $sql = 'SELECT 1 FROM contacts
                WHERE email = :email
                LIMIT 1';

        $statement = $this->pdo->prepare($sql);
        $statement->execute(['email' => $email]);

        return $statement->fetchColumn() !== false;
    }

    public function existsByPhone(string $phone): bool
    {
        $sql = 'SELECT 1 FROM contacts
                WHERE phone = :phone
                LIMIT 1';

        $statement = $this->pdo->prepare($sql);
        $statement->execute(['phone' => $phone]);

        return $statement->fetchColumn() !== false;
    }

    /**
     * @return list<Contact>
     */
    public function findAll(int $limit, int $offset): array
    {
        $sql = 'SELECT id, name, email, phone, created_at
                FROM contacts
                ORDER BY created_at DESC, id DESC
                LIMIT :limit OFFSET :offset';

        $statement = $this->pdo->prepare($sql);

        $statement->bindValue(':limit', $limit, PDO::PARAM_INT);
        $statement->bindValue(':offset', $offset, PDO::PARAM_INT);

        $statement->execute();

        $contacts = [];

        while ($row = $statement->fetch()) {
            $contacts[] = $this->hydrate($row);
        }

        return $contacts;
    }

    public function count(): int
    {
        return (int) $this->pdo
            ->query('SELECT COUNT(*) FROM contacts')
            ->fetchColumn();
    }

    private function findById(int $id): Contact
    {
        $sql = 'SELECT id, name, email, phone, created_at
                FROM contacts
                WHERE id = :id';

        $statement = $this->pdo->prepare($sql);
        $statement->execute(['id' => $id]);

        $row = $statement->fetch();

        if ($row === false) {
            throw new RuntimeException(
                'No se pudo recuperar el contacto registrado.'
            );
        }

        return $this->hydrate($row);
    }

    private function hydrate(array $row): Contact
    {
        return new Contact(
            id: (int) $row['id'],
            name: $row['name'],
            email: $row['email'],
            phone: $row['phone'],
            createdAt: new DateTimeImmutable(
                $row['created_at'],
                new DateTimeZone('UTC')
            )
        );
    }
}