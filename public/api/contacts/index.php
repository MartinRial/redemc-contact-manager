<?php

declare(strict_types=1);

use App\Application\Exception\ValidationException;
use App\Application\UseCase\CreateContact;
use App\Application\UseCase\DeleteContact;
use App\Application\UseCase\GetContact;
use App\Application\UseCase\ListContacts;
use App\Application\UseCase\UpdateContact;
use App\Application\Validation\ContactValidator;
use App\Domain\ContactNotFoundException;
use App\Domain\DuplicateContactException;
use App\Http\Controller\ContactController;
use App\Infrastructure\Database\DatabaseConnection;
use App\Infrastructure\Persistence\MySqlContactRepository;

ini_set('display_errors', '0');
ini_set('log_errors', '1');

require dirname(__DIR__, 3) . '/vendor/autoload.php';

const MAX_BODY_SIZE = 8192;

// Generar respuestas HTTP en formato JSON

function respond(array $data, int $status = 200): never
{
    $json = json_encode(
        $data,
        JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
    );

    http_response_code($status);

    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');

    echo $json;

    exit;
}

// Construir el controlador y sus dependencias

function buildController(): ContactController
{
    $repository = new MySqlContactRepository(DatabaseConnection::connect(...));
    $validator = new ContactValidator();

    return new ContactController(
        new CreateContact($repository, $validator),
        new ListContacts($repository),
        new GetContact($repository),
        new UpdateContact($repository, $validator),
        new DeleteContact($repository)
    );
}

function readRequestBody(): string
{
    // Validar tamaño declarado de la solicitud

    $contentLength = $_SERVER['CONTENT_LENGTH'] ?? null;

    if (
        $contentLength !== null &&
        (int) $contentLength > MAX_BODY_SIZE
    ) {
        respond([
            'success' => false,
            'message' => 'La solicitud supera el tamaño permitido.',
        ], 413);
    }

    // Leer el cuerpo con un límite real de bytes

    $rawBody = file_get_contents(
        'php://input',
        false,
        null,
        0,
        MAX_BODY_SIZE + 1
    );

    if ($rawBody === false) {
        respond([
            'success' => false,
            'message' => 'No se pudo leer la solicitud.',
        ], 400);
    }

    if (strlen($rawBody) > MAX_BODY_SIZE) {
        respond([
            'success' => false,
            'message' => 'La solicitud supera el tamaño permitido.',
        ], 413);
    }

    return $rawBody;
}

function readJsonObject(): array
{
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

    $rawBody = readRequestBody();

    // Validar estructura JSON

    try {
        $body = json_decode(
            $rawBody,
            false,
            512,
            JSON_THROW_ON_ERROR
        );

    } catch (JsonException) {
        respond([
            'success' => false,
            'message' => 'JSON inválido.',
        ], 400);
    }

    if (!$body instanceof stdClass) {
        respond([
            'success' => false,
            'message' => 'El cuerpo debe ser un objeto JSON.',
        ], 400);
    }

    return get_object_vars($body);
}

function parseContactId(mixed $rawId): int
{
    $id = is_string($rawId) && preg_match('/\A[1-9][0-9]{0,9}\z/', $rawId) === 1
        ? (int) $rawId
        : 0;

    if ($id < 1 || $id > 4294967295) {
        throw new ValidationException([
            'id' => 'El ID debe ser un entero positivo válido.',
        ]);
    }

    return $id;
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    $isItem = array_key_exists('id', $_GET);
    $allowedMethods = $isItem ? ['GET', 'PUT', 'DELETE'] : ['GET', 'POST'];

    if (!in_array($method, $allowedMethods, true)) {
        header('Allow: ' . implode(', ', $allowedMethods));

        respond([
            'success' => false,
            'message' => 'Método no permitido.',
        ], 405);
    }

    if ($isItem) {
        if ($method !== 'GET' && getenv('CONTACT_MANAGEMENT_ENABLED') !== 'true') {
            respond([
                'success' => false,
                'message' => 'La gestión de contactos está deshabilitada.',
            ], 403);
        }

        $id = parseContactId($_GET['id']);

        if ($method === 'GET') {
            respond([
                'success' => true,
                'data' => buildController()->show($id),
            ]);
        }

        if ($method === 'DELETE') {
            if (readRequestBody() !== '') {
                respond([
                    'success' => false,
                    'message' => 'La eliminación no admite un cuerpo de solicitud.',
                ], 400);
            }

            buildController()->delete($id);

            respond([
                'success' => true,
                'message' => 'Contacto eliminado correctamente.',
                'data' => ['id' => $id],
            ]);
        }

        $data = readJsonObject();

        respond([
            'success' => true,
            'message' => 'Contacto actualizado correctamente.',
            'data' => buildController()->update($id, $data),
        ]);
    }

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
            'data' => buildController()->index($page, $search),
        ]);
    }

    $data = readJsonObject();

    respond([
        'success' => true,
        'message' => 'Contacto registrado correctamente.',
        'data' => buildController()->create($data),
    ], 201);

} catch (ContactNotFoundException $exception) {

    respond([
        'success' => false,
        'message' => $exception->getMessage(),
    ], 404);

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
