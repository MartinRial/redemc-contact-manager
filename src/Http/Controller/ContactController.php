<?php

declare(strict_types=1);

namespace App\Http\Controller;

use App\Application\UseCase\CreateContact;
use App\Application\UseCase\DeleteContact;
use App\Application\UseCase\GetContact;
use App\Application\UseCase\ListContacts;
use App\Application\UseCase\UpdateContact;
use App\Domain\Contact;

final class ContactController
{
    public function __construct(
        private readonly CreateContact $createContact,
        private readonly ListContacts $listContacts,
        private readonly GetContact $getContact,
        private readonly UpdateContact $updateContact,
        private readonly DeleteContact $deleteContact
    ) {
    }

    public function create(array $data): array
    {
        $contact = $this->createContact->execute(
            $data['name'] ?? null,
            $data['email'] ?? null,
            $data['phone'] ?? null
        );

        return $this->serializeContact($contact);
    }

    public function index(
        int $page = 1,
        string $search = ''
    ): array {
        $result = $this->listContacts->execute($page, $search);

        $result['contacts'] = array_map(
            fn (Contact $contact): array =>
                $this->serializeContact($contact),
            $result['contacts']
        );

        return $result;
    }

    public function show(int $id): array
    {
        return $this->serializeContact($this->getContact->execute($id));
    }

    public function update(int $id, array $data): array
    {
        $contact = $this->updateContact->execute(
            $id,
            $data['name'] ?? null,
            $data['email'] ?? null,
            $data['phone'] ?? null
        );

        return $this->serializeContact($contact);
    }

    public function delete(int $id): void
    {
        $this->deleteContact->execute($id);
    }

    private function serializeContact(Contact $contact): array
    {
        return [
            'id' => $contact->id,
            'name' => $contact->name,
            'email' => $contact->email,
            'phone' => $contact->phone,
            'createdAt' => $contact->createdAt->format(DATE_ATOM),
        ];
    }
}
