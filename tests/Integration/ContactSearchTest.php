<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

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

$token = bin2hex(random_bytes(6));

$pdo->beginTransaction();

try {
    $repository->create(
        'María Fernández',
        "maria-{$token}@example.com",
        null
    );

    $repository->create(
        'Juan Rodríguez',
        "juan-{$token}@example.com",
        null
    );

    $repository->create(
        'María López',
        "lopez-{$token}@example.com",
        null
    );

    // Búsqueda por nombre

    $results = $repository->findAll(8, 0, 'María');

    check(count($results) >= 2, 'Busqueda por nombre');

    // Búsqueda por correo

    check(
        $repository->count("juan-{$token}") === 1,
        'Busqueda por correo'
    );

    // Búsqueda sin distinguir mayúsculas

    check(
        $repository->count(strtoupper($token)) === 3,
        'Busqueda insensible a mayusculas'
    );

    // Total de coincidencias

    check(
        $repository->count($token) === 3,
        'Cantidad de coincidencias'
    );

    // Paginación con filtro

    check(
        count($repository->findAll(2, 0, $token)) === 2,
        'Limite de resultados filtrados'
    );

    check(
        count($repository->findAll(2, 2, $token)) === 1,
        'Desplazamiento de resultados filtrados'
    );

    // Búsqueda sin resultados

    check(
        $repository->findAll(8, 0, "inexistente-{$token}") === [],
        'Busqueda sin coincidencias'
    );

    // Comodines SQL tratados como texto

    check(
        $repository->count("%{$token}") === 0,
        'Escape del comodin porcentaje'
    );

    check(
        $repository->count("_{$token}") === 0,
        'Escape del comodin guion bajo'
    );

    // Intento de inyección SQL

    check(
        $repository->count("' OR 1=1 -- ") === 0,
        'Consulta parametrizada'
    );

    echo PHP_EOL . 'All search checks passed.' . PHP_EOL;

} finally {
    $pdo->rollBack();
}