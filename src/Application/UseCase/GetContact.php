<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Domain\Contact;
use App\Domain\ContactNotFoundException;
use App\Domain\ContactRepositoryInterface;

final class GetContact
{
    public function __construct(
        private readonly ContactRepositoryInterface $repository
    ) {
    }

    public function execute(int $id): Contact
    {
        return $this->repository->findById($id)
            ?? throw new ContactNotFoundException();
    }
}
