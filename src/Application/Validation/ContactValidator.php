<?php

declare(strict_types=1);

namespace App\Application\Validation;

use App\Application\Exception\ValidationException;

final class ContactValidator
{
    private const NAME_PATTERN = '/\A[\p{L} ]+\z/u';

    private const EMAIL_PATTERN =
        '/\A[^@\s]+@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\z/';

    private const PHONE_PATTERN = '/\A09[0-9]{7}\z/';

    /**
     * @return array{name: string, email: string, phone: ?string}
     */
    public function validate(
        mixed $name,
        mixed $email,
        mixed $phone = null
    ): array {
        $errors = [];

        if (!is_string($name) || trim($name) === '') {
            $errors['name'] = 'El nombre es obligatorio.';
        } else {
            $name = trim($name, ' ');

            if (preg_match(self::NAME_PATTERN, $name) !== 1) {
                $errors['name'] =
                    'El nombre solo puede contener letras y espacios.';
            } elseif (preg_match('/\A.{1,150}\z/u', $name) !== 1) {
                $errors['name'] =
                    'El nombre no puede superar los 150 caracteres.';
            }
        }

        if (!is_string($email) || trim($email) === '') {
            $errors['email'] =
                'El correo electrónico es obligatorio.';
        } elseif (
            strlen($email) > 254 ||
            preg_match(self::EMAIL_PATTERN, $email) !== 1 ||
            filter_var($email, FILTER_VALIDATE_EMAIL) === false
        ) {
            $errors['email'] =
                'Ingresá un correo electrónico válido.';
        }

        if ($phone === '') {
            $phone = null;
        }

        if (
            $phone !== null &&
            (
                !is_string($phone) ||
                preg_match(self::PHONE_PATTERN, $phone) !== 1
            )
        ) {
            $errors['phone'] =
                'El teléfono debe contener nueve dígitos y comenzar por 09.';
        }

        if ($errors !== []) {
            throw new ValidationException($errors);
        }

        return [
            'name' => $name,
            'email' => strtolower($email),
            'phone' => $phone,
        ];
    }
}