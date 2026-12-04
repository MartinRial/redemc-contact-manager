<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Application\Validation\ContactUniqueness;
use App\Application\Validation\ContactValidator;
use App\Domain\Contact;
use App\Domain\ContactNotFoundException;
use App\Domain\ContactRepositoryInterface;
use App\Domain\DuplicateContactException;

final class UpdateContact
{
    public function __construct(
        private readonly ContactRepositoryInterface $repository,
        private readonly ContactValidator $validator
    ) {
    }

    public function execute(
        int $id,
        mixed $name,
        mixed $email,
        mixed $phone = null
    ): Contact {
        $data = $this->validator->validate($name, $email, $phone);

        try {
            $contact = $this->repository->update(
                $id,
                $data['name'],
                $data['email'],
                $data['phone']
            );
        } catch (DuplicateContactException $exception) {
            throw new DuplicateContactException(
                ContactUniqueness::findConflicts(
                    $this->repository,
                    $data['email'],
                    $data['phone'],
                    $id
                ),
                $exception
            );
        }

        return $contact ?? throw new ContactNotFoundException();
    }
}
