<?php

declare(strict_types=1);

use App\Application\Exception\ValidationException;
use App\Application\UseCase\CreateContact;
use App\Application\UseCase\ListContacts;
use App\Application\Validation\ContactValidator;
use App\Domain\DuplicateContactException;
use App\Http\Controller\ContactController;
use App\Infrastructure\Database\DatabaseConnection;
use App\Infrastructure\Persistence\MySqlContactRepository;

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require dirname(__DIR__, 3) . '/vendor/autoload.php';

function respond(array $data, int $status = 200): never
{
    http_response_code($status);

    header('Content-Type: application/json; charset=utf-8');

    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
    );

    exit;
}

try {
    $method = $_SERVER['REQUEST_METHOD'];

    if (!in_array($method, ['GET', 'POST'], true)) {
        header('Allow: GET, POST');

        respond([
            'success' => false,
            'message' => 'Método no permitido.',
        ], 405);
    }

    $pdo = DatabaseConnection::connect();

    $repository = new MySqlContactRepository($pdo);

    $controller = new ContactController(
        new CreateContact($repository, new ContactValidator()),
        new ListContacts($repository)
    );

   if ($method === 'GET') {
    $rawPage = $_GET['page'] ?? '1';

    $page = is_string($rawPage)
        ? filter_var($rawPage, FILTER_VALIDATE_INT, [
            'options' => ['min_range' => 1],
        ])
        : false;

    if ($page === false) {
        throw new ValidationException([
            'page' => 'La página debe ser un entero positivo.',
        ]);
    }

    $search = $_GET['search'] ?? '';

    if (!is_string($search)) {
        throw new ValidationException([
            'search' => 'El criterio de búsqueda debe ser texto.',
        ]);
    }

    respond([
        'success' => true,
        'data' => $controller->index($page, $search),
    ]);
}

    $contentType = strtolower(trim(explode(
        ';',
        $_SERVER['CONTENT_TYPE'] ?? ''
    )[0]));

    if ($contentType !== 'application/json') {
        respond([
            'success' => false,
            'message' => 'Se requiere contenido JSON.',
        ], 415);
    }

    $body = json_decode(
        file_get_contents('php://input'),
        false,
        512,
        JSON_THROW_ON_ERROR
    );

    if (!$body instanceof stdClass) {
        respond([
            'success' => false,
            'message' => 'El cuerpo debe ser un objeto JSON.',
        ], 400);
    }

    $contact = $controller->create(get_object_vars($body));

    respond([
        'success' => true,
        'message' => 'Contacto registrado correctamente.',
        'data' => $contact,
    ], 201);

} catch (JsonException $exception) {
    respond([
        'success' => false,
        'message' => 'JSON inválido.',
    ], 400);

} catch (ValidationException $exception) {
    respond([
        'success' => false,
        'message' => $exception->getMessage(),
        'errors' => $exception->getErrors(),
    ], 422);

} catch (DuplicateContactException $exception) {
    $errors = [];

    foreach ($exception->fields as $field) {
        $errors[$field] = match ($field) {
            'email' => 'El correo electrónico ya está registrado.',
            'phone' => 'El teléfono ya está registrado.',
            default => 'El valor ya está registrado.',
        };
    }

    respond([
        'success' => false,
        'message' => $exception->getMessage(),
        'errors' => $errors,
    ], 409);

} catch (Throwable $exception) {
    error_log(
        get_class($exception) . ': ' . $exception->getCode()
    );

    respond([
        'success' => false,
        'message' => 'Ocurrió un error interno.',
    ], 500);
}