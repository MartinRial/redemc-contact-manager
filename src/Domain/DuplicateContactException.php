<?php

declare(strict_types=1);

namespace App\Domain;

use RuntimeException;
use Throwable;

final class DuplicateContactException extends RuntimeException
{
    /**
     * @param list<string> $fields
     */
    public function __construct(
        public readonly array $fields = [],
        ?Throwable $previous = null
    ) {
        parent::__construct(
            'El contacto contiene datos duplicados.',
            0,
            $previous
        );
    }
}