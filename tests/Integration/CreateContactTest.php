<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

use App\Application\Exception\ValidationException;
use App\Application\UseCase\CreateContact;
use App\Application\Validation\ContactValidator;
use App\Domain\DuplicateContactException;
use App\Infrastructure\Database\DatabaseConnection;
use App\Infrastructure\Persistence\MySqlContactRepository;

function check(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException("FAIL: {$message}");
    }

    echo "PASS: {$message}" . PHP_EOL;
}

$pdo = DatabaseConnection::connect();
$repository = new MySqlContactRepository($pdo);
$validator = new ContactValidator();

$createContact = new CreateContact(
    $repository,
    $validator
);

$pdo->beginTransaction();

try {
    $initialCount = $repository->count();

    $contact = $createContact->execute(
        '  María Núñez  ',
        'MARIA@EXAMPLE.COM',
        '099123456'
    );

    check(
        $contact->name === 'María Núñez' &&
        $contact->email === 'maria@example.com',
        'Registro y normalizacion'
    );

    // Validacion de datos incorrectos

    try {
        $createContact->execute('Juan123', 'incorrecto');

        throw new RuntimeException('Se aceptaron datos invalidos.');
    } catch (ValidationException $exception) {
        check(
            array_keys($exception->getErrors()) === ['name', 'email'],
            'Rechazo de datos invalidos'
        );
    }

    // Validacion de duplicados

    $duplicateCases = [
        ['MARIA@EXAMPLE.COM', null, ['email']],
        ['otro@example.com', '099123456', ['phone']],
        ['maria@example.com', '099123456', ['email', 'phone']],
    ];

    foreach ($duplicateCases as [$email, $phone, $fields]) {
        try {
            $createContact->execute('Juan Perez', $email, $phone);

            throw new RuntimeException('Se acepto un duplicado.');
        } catch (DuplicateContactException $exception) {
            check(
                $exception->fields === $fields,
                'Duplicado: ' . implode(', ', $fields)
            );
        }
    }

    // Telefono opcional

    $contact = $createContact->execute(
        'Juan Perez',
        'juan@example.com'
    );

    check(
        $contact->phone === null,
        'Registro sin telefono'
    );

    // Restricciones directamente desde el repositorio

    $repositoryDuplicates = [
        ['MARIA@EXAMPLE.COM', null],
        ['otro@example.com', '099123456'],
    ];

    foreach ($repositoryDuplicates as [$email, $phone]) {
        try {
            $repository->create('Pedro Perez', $email, $phone);

            throw new RuntimeException('MySQL acepto un duplicado.');
        } catch (DuplicateContactException $exception) {
            check(
                true,
                'Restriccion UNIQUE y traduccion de excepcion'
            );
        }
    }

    check(
        $repository->count() === $initialCount + 2,
        'Solo se persistieron contactos validos'
    );

    echo PHP_EOL . 'All use case checks passed.' . PHP_EOL;

} finally {
    $pdo->rollBack();
}