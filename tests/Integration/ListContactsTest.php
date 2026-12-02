<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

use App\Application\Exception\ValidationException;
use App\Application\UseCase\ListContacts;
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
$listContacts = new ListContacts($repository);

if ($repository->count() !== 0) {
    throw new RuntimeException(
        'Esta prueba requiere una base de desarrollo vacia.'
    );
}

$pdo->beginTransaction();

try {
    $result = $listContacts->execute();

    check(
        $result['contacts'] === [] && $result['total'] === 0,
        'Listado vacio'
    );

    for ($i = 1; $i <= 19; $i++) {
        $repository->create(
            'Contacto Prueba',
            "contacto{$i}@example.com",
            null
        );
    }

    $firstPage = $listContacts->execute(1);
    $secondPage = $listContacts->execute(2);
    $thirdPage = $listContacts->execute(3);

    check($firstPage['total'] === 19, 'Total de contactos');

    check($firstPage['totalPages'] === 3, 'Total de paginas');

    check(count($firstPage['contacts']) === 8, 'Primera pagina');

    check(count($secondPage['contacts']) === 8, 'Segunda pagina');

    check(count($thirdPage['contacts']) === 3, 'Ultima pagina');

    check(
        $firstPage['contacts'][0]->email === 'contacto19@example.com',
        'Contacto mas reciente primero'
    );

    check(
        $secondPage['contacts'][0]->email === 'contacto11@example.com',
        'Desplazamiento correcto'
    );

    check(
        $listContacts->execute(100)['page'] === 3,
        'Pagina superior al limite'
    );

    try {
        $listContacts->execute(0);

        throw new RuntimeException('Se acepto una pagina invalida.');
    } catch (ValidationException $exception) {
        check(
            isset($exception->getErrors()['page']),
            'Rechazo de pagina invalida'
        );
    }

    echo PHP_EOL . 'All pagination checks passed.' . PHP_EOL;

} finally {
    $pdo->rollBack();
}