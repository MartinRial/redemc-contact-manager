<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

use App\Domain\Contact;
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

$pdo->beginTransaction();

try {
    $initialCount = $repository->count();

    $firstContact = $repository->create(
        'Ana Perez',
        'ana@example.com',
        '099123456'
    );

    check(
        $firstContact instanceof Contact,
        'Contact creation'
    );

    check(
        $repository->existsByEmail('ana@example.com'),
        'Existing email'
    );

    check(
        $repository->existsByEmail('ANA@EXAMPLE.COM'),
        'Case-insensitive email'
    );

    check(
        $repository->existsByPhone('099123456'),
        'Existing phone'
    );

    check(
        !$repository->existsByEmail('unknown@example.com'),
        'Non-existing email'
    );

    $secondContact = $repository->create(
        'Juan Rodriguez',
        'juan@example.com',
        null
    );

    check(
        $secondContact->phone === null,
        'Optional phone'
    );

    $thirdContact = $repository->create(
        'Maria Lopez',
        'maria@example.com',
        null
    );

    check(
        $thirdContact->phone === null,
        'Multiple null phones'
    );

    check(
        $repository->count() === $initialCount + 3,
        'Contact count'
    );

    $contacts = $repository->findAll(2, 0);

    check(
        count($contacts) === 2,
        'Pagination limit'
    );

    check(
        $contacts[0]->id === $thirdContact->id,
        'Newest contact first'
    );

    $nextPage = $repository->findAll(2, 2);

    check(
        $nextPage[0]->id === $firstContact->id,
        'Pagination offset'
    );

    echo PHP_EOL . 'All integration checks passed.' . PHP_EOL;

} finally {
    $pdo->rollBack();
}