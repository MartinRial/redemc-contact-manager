<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Application\Validation\ContactUniqueness;
use App\Application\Validation\ContactValidator;
use App\Domain\Contact;
use App\Domain\ContactRepositoryInterface;
use App\Domain\DuplicateContactException;

final class CreateContact
{
    public function __construct(
        private readonly ContactRepositoryInterface $repository,
        private readonly ContactValidator $validator
    ) {
    }

    public function execute(
        mixed $name,
        mixed $email,
        mixed $phone = null
    ): Contact {
        $data = $this->validator->validate(
            $name,
            $email,
            $phone
        );

        $duplicates = ContactUniqueness::findConflicts(
            $this->repository,
            $data['email'],
            $data['phone']
        );

        if ($duplicates !== []) {
            throw new DuplicateContactException($duplicates);
        }

        try {
            return $this->repository->create(
                $data['name'],
                $data['email'],
                $data['phone']
            );
        } catch (DuplicateContactException $exception) {
            throw new DuplicateContactException(
                ContactUniqueness::findConflicts(
                    $this->repository,
                    $data['email'],
                    $data['phone']
                ),
                $exception
            );
        }
    }
}
