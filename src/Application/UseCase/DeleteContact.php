<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Domain\ContactNotFoundException;
use App\Domain\ContactRepositoryInterface;

final class DeleteContact
{
    public function __construct(
        private readonly ContactRepositoryInterface $repository
    ) {
    }

    public function execute(int $id): void
    {
        if (!$this->repository->delete($id)) {
            throw new ContactNotFoundException();
        }
    }
}
