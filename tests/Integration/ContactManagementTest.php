<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

use App\Application\Exception\ValidationException;
use App\Application\UseCase\CreateContact;
use App\Application\UseCase\DeleteContact;
use App\Application\UseCase\GetContact;
use App\Application\UseCase\UpdateContact;
use App\Application\Validation\ContactValidator;
use App\Domain\ContactNotFoundException;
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

function expectException(string $expectedClass, callable $operation): Throwable
{
    try {
        $operation();
    } catch (Throwable $exception) {
        if ($exception instanceof $expectedClass) {
            return $exception;
        }

        throw $exception;
    }

    throw new RuntimeException("FAIL: Se esperaba {$expectedClass}.");
}

$pdo = DatabaseConnection::connect();
$repository = new MySqlContactRepository($pdo);
$validator = new ContactValidator();
$create = new CreateContact($repository, $validator);
$get = new GetContact($repository);
$update = new UpdateContact($repository, $validator);
$delete = new DeleteContact($repository);

$pdo->beginTransaction();

try {
    $initialCount = $repository->count();
    $first = $create->execute('Ana Prueba', 'ana-gestion@example.test', '099730001');
    $second = $create->execute('Raul Prueba', 'raul-gestion@example.test', '099730002');

    check($get->execute($first->id) == $first, 'Consulta individual por ID');

    $updated = $update->execute(
        $first->id,
        '  Ana Editada  ',
        'ANA-GESTION@EXAMPLE.TEST',
        $first->phone
    );
    check(
        $updated->name === 'Ana Editada'
        && $updated->email === $first->email
        && $updated->phone === $first->phone,
        'Edicion normalizada con correo y telefono propios'
    );
    check(
        $updated->id === $first->id && $updated->createdAt == $first->createdAt,
        'ID y fecha original de creacion conservados'
    );
    check(
        $update->execute($first->id, $updated->name, $updated->email, $updated->phone) == $updated,
        'Edicion sin modificaciones exitosa'
    );

    $invalid = expectException(
        ValidationException::class,
        fn () => $update->execute($first->id, '123', 'sin-arroba', '123')
    );
    check(
        array_keys($invalid->getErrors()) === ['name', 'email', 'phone'],
        'Edicion valida los tres campos con las reglas existentes'
    );

    $duplicateCases = [
        [strtoupper($second->email), $updated->phone, ['email']],
        [$updated->email, $second->phone, ['phone']],
        [$second->email, $second->phone, ['email', 'phone']],
    ];

    foreach ($duplicateCases as [$email, $phone, $fields]) {
        $duplicate = expectException(
            DuplicateContactException::class,
            fn () => $update->execute($first->id, $updated->name, $email, $phone)
        );
        check($duplicate->fields === $fields, 'Edicion rechaza duplicado: ' . implode(', ', $fields));
    }
    check($get->execute($first->id) == $updated, 'Los intentos rechazados conservan el contacto');

    $directDuplicate = expectException(
        DuplicateContactException::class,
        fn () => $repository->update($first->id, $updated->name, $second->email, null)
    );
    check($directDuplicate->getPrevious() instanceof PDOException, 'UNIQUE protege la escritura directa');

    $withoutPhone = $update->execute($first->id, $updated->name, 'ana-nueva@example.test');
    check(
        $withoutPhone->email === 'ana-nueva@example.test' && $withoutPhone->phone === null,
        'Sustitucion de correo y limpieza de telefono opcional'
    );
    check($get->execute($first->id) == $withoutPhone, 'Consulta refleja los cambios persistidos');

    $delete->execute($first->id);
    check(
        $repository->count() === $initialCount + 1 && $get->execute($second->id) == $second,
        'Borrado elimina una sola fila'
    );
    expectException(ContactNotFoundException::class, fn () => $get->execute($first->id));
    check(true, 'Consulta de contacto eliminado devuelve inexistencia');
    expectException(
        ContactNotFoundException::class,
        fn () => $update->execute($first->id, $second->name, $second->email, $second->phone)
    );
    check(true, 'Edicion de contacto inexistente devuelve inexistencia incluso con valores duplicados');
    expectException(ContactNotFoundException::class, fn () => $delete->execute($first->id));
    check(true, 'Borrado repetido devuelve inexistencia');

    $reused = $create->execute('Otro Contacto', $withoutPhone->email, $first->phone);
    check(
        $reused->id !== $first->id && $reused->email === $withoutPhone->email && $reused->phone === $first->phone,
        'Los valores liberados se pueden registrar nuevamente'
    );
    check($pdo->inTransaction(), 'El repositorio conserva la transaccion externa de pruebas');

    echo PHP_EOL . 'All contact management integration checks passed.' . PHP_EOL;
} finally {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
}
