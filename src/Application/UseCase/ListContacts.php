<?php

declare(strict_types=1);

namespace App\Application\UseCase;

use App\Application\Exception\ValidationException;
use App\Domain\ContactRepositoryInterface;

final class ListContacts
{
    private const PAGE_SIZE = 8;
    private const MAX_SEARCH_LENGTH = 150;

    public function __construct(
        private readonly ContactRepositoryInterface $repository
    ) {
    }

    public function execute(
        int $page = 1,
        string $search = ''
    ): array {
        if ($page < 1) {
            throw new ValidationException([
                'page' => 'La página debe ser mayor o igual a 1.',
            ]);
        }

        $search = trim($search);

        if (preg_match('/\A.{0,150}\z/u', $search) !== 1) {
            throw new ValidationException([
                'search' => 'La búsqueda debe contener un máximo de '
                    . self::MAX_SEARCH_LENGTH . ' caracteres válidos.',
            ]);
        }

        $total = $this->repository->count($search);

        $totalPages = max(
            1,
            (int) ceil($total / self::PAGE_SIZE)
        );

        $page = min($page, $totalPages);

        $offset = ($page - 1) * self::PAGE_SIZE;

        $contacts = $this->repository->findAll(
            self::PAGE_SIZE,
            $offset,
            $search
        );

        return [
            'contacts' => $contacts,
            'page' => $page,
            'pageSize' => self::PAGE_SIZE,
            'total' => $total,
            'totalPages' => $totalPages,
        ];
    }
}