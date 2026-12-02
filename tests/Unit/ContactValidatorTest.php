<?php

declare(strict_types=1);

require getcwd() . '/vendor/autoload.php';

use App\Application\Validation\ContactValidator;
use App\Application\Exception\ValidationException;

$validator = new ContactValidator();

function check(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException("FAIL: {$message}");
    }

    echo "PASS: {$message}" . PHP_EOL;
}

// Casos válidos

$result = $validator->validate(
    '  María Núñez  ',
    'MARIA@EXAMPLE.COM',
    '099123456'
);

check(
    $result['name'] === 'María Núñez',
    'Nombre con tildes y espacios exteriores'
);

check(
    $result['email'] === 'maria@example.com',
    'Normalizacion del correo'
);

check(
    $result['phone'] === '099123456',
    'Telefono valido'
);

$result = $validator->validate(
    'Juan Perez',
    'juan@example.com',
    ''
);

check(
    $result['phone'] === null,
    'Telefono opcional'
);

// Casos inválidos

$invalidCases = [
    ['', 'juan@example.com', null, ['name']],
    ['   ', 'juan@example.com', null, ['name']],
    ['Juan123', 'juan@example.com', null, ['name']],
    ['Juan@', 'juan@example.com', null, ['name']],
    [str_repeat('A', 151), 'juan@example.com', null, ['name']],
    ['Juan Perez', '', null, ['email']],
    ['Juan Perez', 'juan@gmail', null, ['email']],
    ['Juan Perez', 'juan..perez@example.com', null, ['email']],
    ['Juan Perez', 'juan@example.com', '099123', ['phone']],
    ['Juan Perez', 'juan@example.com', '089123456', ['phone']],
    ['Juan Perez', 'juan@example.com', '+59899123456', ['phone']],
    ['Juan Perez', 'juan@example.com', '099 123 456', ['phone']],
    ['Juan Perez', 'juan@example.com', '099-123456', ['phone']],
    ['Juan Perez', 'juan@example.com', 99123456, ['phone']],
    [[], 'juan@example.com', null, ['name']],
    ['', 'incorrecto', '123', ['name', 'email', 'phone']],
];

foreach ($invalidCases as $index => $case) {
    [$name, $email, $phone, $expectedFields] = $case;

    try {
        $validator->validate($name, $email, $phone);

        throw new RuntimeException(
            'Se aceptaron datos invalidos.'
        );
    } catch (ValidationException $exception) {
        check(
            array_keys($exception->getErrors()) === $expectedFields,
            'Caso invalido ' . ($index + 1)
        );
    }
}

echo PHP_EOL . 'All validation checks passed.' . PHP_EOL;