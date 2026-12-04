<?php

declare(strict_types=1);

namespace App\Infrastructure\Persistence;

use App\Domain\Contact;
use App\Domain\ContactRepositoryInterface;
use App\Domain\DuplicateContactException;
use Closure;
use DateTimeImmutable;
use DateTimeZone;
use PDO;
use PDOException;
use PDOStatement;
use RuntimeException;
use Throwable;

final class MySqlContactRepository implements ContactRepositoryInterface
{
    /** @param PDO|Closure(): PDO $pdo */
    public function __construct(
        private PDO|Closure $pdo
    ) {
    }

    private function connection(): PDO
    {
        if ($this->pdo instanceof Closure) {
            $this->pdo = ($this->pdo)();
        }

        return $this->pdo;
    }

    public function create(
        string $name,
        string $email,
        ?string $phone
    ): Contact {
        $sql = 'INSERT INTO contacts (name, email, phone)
                VALUES (:name, :email, :phone)';

        $this->executeContactWrite($sql, [
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
        ]);

        $id = (int) $this->connection()->lastInsertId();

        return $this->findById($id) ?? throw new RuntimeException(
            'No se pudo recuperar el contacto registrado.'
        );
    }

    public function findById(int $id): ?Contact
    {
        return $this->selectById($id);
    }

    public function update(
        int $id,
        string $name,
        string $email,
        ?string $phone
    ): ?Contact {
        $pdo = $this->connection();
        $ownsTransaction = !$pdo->inTransaction();
        if ($ownsTransaction) {
            $pdo->beginTransaction();
        }

        try {
            $contact = $this->selectById($id, lock: true);

            if ($contact !== null) {
                $this->executeContactWrite(
                    'UPDATE contacts
                     SET name = :name, email = :email, phone = :phone
                     WHERE id = :id',
                    [
                        'id' => $id,
                        'name' => $name,
                        'email' => $email,
                        'phone' => $phone,
                    ]
                );

                $contact = new Contact(
                    $id,
                    $name,
                    $email,
                    $phone,
                    $contact->createdAt
                );
            }

            if ($ownsTransaction) {
                $pdo->commit();
            }

            return $contact;
        } catch (Throwable $exception) {
            if ($ownsTransaction && $pdo->inTransaction()) {
                $pdo->rollBack();
            }

            throw $exception;
        }
    }

    public function delete(int $id): bool
    {
        $statement = $this->connection()->prepare('DELETE FROM contacts WHERE id = :id');
        $statement->execute(['id' => $id]);

        return $statement->rowCount() === 1;
    }

    private function executeContactWrite(string $sql, array $parameters): void
    {
        $statement = $this->connection()->prepare($sql);
        try {
            $statement->execute($parameters);
        } catch (PDOException $exception) {
            if ((int) ($exception->errorInfo[1] ?? 0) === 1062) {
                throw new DuplicateContactException(
                    previous: $exception
                );
            }

            throw $exception;
        }
    }

    public function existsByEmail(string $email, ?int $excludeId = null): bool
    {
        return $this->existsMatching(
            'SELECT 1 FROM contacts WHERE email = :value',
            $email,
            $excludeId
        );
    }

    public function existsByPhone(string $phone, ?int $excludeId = null): bool
    {
        return $this->existsMatching(
            'SELECT 1 FROM contacts WHERE phone = :value',
            $phone,
            $excludeId
        );
    }

    private function existsMatching(string $sql, string $value, ?int $excludeId): bool
    {
        $parameters = ['value' => $value];
        if ($excludeId !== null) {
            $sql .= ' AND id <> :exclude_id';
            $parameters['exclude_id'] = $excludeId;
        }

        $statement = $this->connection()->prepare($sql . ' LIMIT 1');
        $statement->execute($parameters);

        return $statement->fetchColumn() !== false;
    }

    /**
     * @return list<Contact>
     */
    public function findAll(
        int $limit,
        int $offset,
        string $search = ''
    ): array {
        $sql = 'SELECT id, name, email, phone, created_at
                FROM contacts';

        if ($search !== '') {
            $sql .= " WHERE (
                name LIKE :search_name ESCAPE '!'
                OR email LIKE :search_email ESCAPE '!'
            )";
        }

        $sql .= ' ORDER BY created_at DESC, id DESC
                  LIMIT :limit OFFSET :offset';

        $statement = $this->connection()->prepare($sql);

        if ($search !== '') {
            $this->bindSearch($statement, $search);
        }

        $statement->bindValue(':limit', $limit, PDO::PARAM_INT);
        $statement->bindValue(':offset', $offset, PDO::PARAM_INT);

        $statement->execute();

        $contacts = [];

        while ($row = $statement->fetch()) {
            $contacts[] = $this->hydrate($row);
        }

        return $contacts;
    }

    public function count(string $search = ''): int
    {
        $sql = 'SELECT COUNT(*) FROM contacts';

        if ($search !== '') {
            $sql .= " WHERE (
                name LIKE :search_name ESCAPE '!'
                OR email LIKE :search_email ESCAPE '!'
            )";
        }

        $statement = $this->connection()->prepare($sql);

        if ($search !== '') {
            $this->bindSearch($statement, $search);
        }

        $statement->execute();

        return (int) $statement->fetchColumn();
    }

    private function bindSearch(
        PDOStatement $statement,
        string $search
    ): void {
        $escaped = strtr($search, [
            '!' => '!!',
            '%' => '!%',
            '_' => '!_',
        ]);

        $pattern = '%' . $escaped . '%';

        $statement->bindValue(
            ':search_name',
            $pattern,
            PDO::PARAM_STR
        );

        $statement->bindValue(
            ':search_email',
            $pattern,
            PDO::PARAM_STR
        );
    }

    private function selectById(int $id, bool $lock = false): ?Contact
    {
        $sql = 'SELECT id, name, email, phone, created_at
                FROM contacts
                WHERE id = :id';

        if ($lock) {
            $sql .= ' FOR UPDATE';
        }

        $statement = $this->connection()->prepare($sql);
        $statement->execute(['id' => $id]);

        $row = $statement->fetch();

        return $row === false ? null : $this->hydrate($row);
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
