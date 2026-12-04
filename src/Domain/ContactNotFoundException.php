<?php

declare(strict_types=1);

namespace App\Domain;

use RuntimeException;

final class ContactNotFoundException extends RuntimeException
{
    public function __construct()
    {
        parent::__construct('El contacto no existe.');
    }
}
