<?php

declare(strict_types=1);

if ($argc !== 3 && $argc !== 4) {
    throw new InvalidArgumentException(
        'Uso: php tests/Http/ContactManagementTest.php URL_HABILITADA URL_DESHABILITADA '
        . '[URL_SIN_BD] (usar la misma base MySQL descartable para las dos primeras URL).'
    );
}

function check(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException("FAIL: {$message}");
    }

    echo "PASS: {$message}" . PHP_EOL;
}

/**
 * @return array{status: int, headers: array<string, string>, json: array}
 */
function request(
    string $baseUrl,
    string $method,
    array $query = [],
    array|string|null $body = null,
    string $contentType = 'application/json'
): array {
    $url = rtrim($baseUrl, '/') . '/api/contacts/';

    if ($query !== []) {
        $url .= '?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }

    $options = [
        'method' => $method,
        'ignore_errors' => true,
        'follow_location' => 0,
        'timeout' => 5,
    ];

    if ($body !== null) {
        $options['header'] = "Content-Type: {$contentType}\r\n";
        $options['content'] = is_array($body) ? json_encode($body, JSON_THROW_ON_ERROR) : $body;
    }

    $raw = file_get_contents($url, context: stream_context_create(['http' => $options]));

    if ($raw === false || !isset($http_response_header[0])) {
        throw new RuntimeException("Sin respuesta HTTP para {$method} {$url}.");
    }

    $headers = [];

    foreach (array_slice($http_response_header, 1) as $line) {
        [$name, $value] = explode(':', $line, 2);
        $headers[strtolower($name)] = trim($value);
    }

    return [
        'status' => (int) explode(' ', $http_response_header[0], 3)[1],
        'headers' => $headers,
        'json' => json_decode($raw, true, 512, JSON_THROW_ON_ERROR),
    ];
}

function expectStatus(array $response, int $status, string $message): array
{
    $received = $response['status'];
    $headers = $response['headers'];
    $json = $response['json'];

    check(
        $received === $status
        && ($json['success'] ?? null) === ($status < 400)
        && ($headers['content-type'] ?? null) === 'application/json; charset=utf-8'
        && ($headers['cache-control'] ?? null) === 'no-store'
        && ($headers['x-content-type-options'] ?? null) === 'nosniff',
        "{$message} (esperado {$status}; recibido {$received})"
    );

    return $json;
}

[, $enabled, $disabled] = $argv;
$withoutDatabase = $argv[3] ?? null;
$suffix = bin2hex(random_bytes(4));
$search = 'Lote Gestion ' . strtr($suffix, '0123456789', 'klmnopqrst');
$ids = [];

try {
    expectStatus(
        request($enabled, 'PUT', ['id' => 1], '{'),
        400,
        'La instancia habilitada valida JSON invalido'
    );
    expectStatus(
        request($disabled, 'PUT', ['id' => 1], '{'),
        403,
        'La instancia deshabilitada rechaza PUT antes de leer el cuerpo'
    );

    $first = null;
    $second = null;

    for ($number = 0; $number < 9; $number++) {
        $fixture = [
            'name' => $search . ' ' . chr(65 + $number),
            'email' => "gestion-{$suffix}-{$number}@example.test",
            'phone' => match ($number) {
                0 => '099710001',
                1 => '099710002',
                default => null,
            },
        ];
        $data = expectStatus(request($enabled, 'POST', body: $fixture), 201, 'Alta de fixture');
        $contact = $data['data'];
        $ids[] = $contact['id'];

        if ($number === 0) {
            $first = $contact;
        } elseif ($number === 1) {
            $second = $contact;
        }
    }

    $target = ['id' => $first['id']];
    $originalFields = array_intersect_key($first, array_flip(['name', 'email', 'phone']));
    $filter = ['page' => 2, 'search' => $search];
    $before = expectStatus(request($enabled, 'GET', $filter), 200, 'Listado filtrado previo a la gestion');
    check(
        $before['data']['page'] === 2
        && $before['data']['total'] === 9
        && array_column($before['data']['contacts'], 'id') === [$first['id']],
        'La segunda pagina contiene el contacto mas antiguo'
    );

    $detailOff = expectStatus(request($disabled, 'GET', $target), 200, 'El detalle sigue disponible con gestion deshabilitada');
    check($detailOff['data'] === $first, 'Ambas instancias leen el mismo MySQL descartable');
    expectStatus(
        request($disabled, 'PUT', $target, array_replace($originalFields, ['name' => 'Cambio no permitido'])),
        403,
        'PUT deshabilitado rechaza datos validos'
    );
    expectStatus(request($disabled, 'DELETE', $target), 403, 'DELETE deshabilitado');
    $unchanged = expectStatus(request($enabled, 'GET', $target), 200, 'Consulta posterior a operaciones deshabilitadas');
    check($unchanged['data'] === $first, 'Las operaciones rechazadas conservan la fila');

    $method = request($enabled, 'PATCH', $target);
    expectStatus($method, 405, 'Metodo no permitido sobre el detalle');
    check(($method['headers']['allow'] ?? '') === 'GET, PUT, DELETE', 'Allow del recurso individual');
    $collectionMethod = request($enabled, 'DELETE');
    expectStatus($collectionMethod, 405, 'DELETE requiere el recurso individual');
    check(($collectionMethod['headers']['allow'] ?? '') === 'GET, POST', 'Allow de la coleccion sin cambios');

    foreach ([['id' => ['1']], ['id' => '0'], ['id' => '4294967296']] as $badId) {
        expectStatus(request($enabled, 'GET', $badId), 422, 'ID invalido en el detalle');
    }

    expectStatus(request($enabled, 'PUT', $target, '[]'), 400, 'PUT requiere un objeto JSON');
    expectStatus(request($enabled, 'PUT', $target, '{}', 'text/plain'), 415, 'PUT requiere tipo JSON');
    expectStatus(request($enabled, 'DELETE', $target, '{}'), 400, 'DELETE rechaza un cuerpo no vacio');
    $oversized = str_pad(json_encode($originalFields, JSON_THROW_ON_ERROR), 8193, ' ');
    expectStatus(request($enabled, 'PUT', $target, $oversized), 413, 'PUT rechaza 8193 bytes');

    $updatedFields = array_replace($originalFields, [
        'name' => "  {$search} Editado  ",
        'email' => strtoupper($first['email']),
    ]);
    $maxSize = str_pad(json_encode($updatedFields, JSON_THROW_ON_ERROR), 8192, ' ');
    $updated = expectStatus(request($enabled, 'PUT', $target, $maxSize), 200, 'PUT admite 8192 bytes y edita');
    check(
        $updated['data'] === array_replace($first, ['name' => "{$search} Editado"]),
        'PUT conserva ID, fecha, correo propio normalizado y telefono propio'
    );

    $same = expectStatus(request($enabled, 'PUT', $target, $updatedFields), 200, 'PUT sin modificaciones');
    check($same['data'] === $updated['data'], 'PUT identico devuelve la misma representacion');

    $invalid = expectStatus(
        request($enabled, 'PUT', $target, ['name' => '123', 'email' => 'no-valido', 'phone' => '123']),
        422,
        'PUT devuelve errores de validacion'
    );
    check(array_keys($invalid['errors'] ?? []) === ['name', 'email', 'phone'], 'PUT identifica los campos invalidos');

    foreach (['email', 'phone'] as $field) {
        $conflict = expectStatus(
            request($enabled, 'PUT', $target, array_replace($updatedFields, [$field => $second[$field]])),
            409,
            "PUT rechaza el duplicado de {$field}"
        );
        check(isset($conflict['errors'][$field]), "El error de duplicado identifica {$field}");
    }

    $oldResult = expectStatus(request($enabled, 'GET', $target), 200, 'Detalle posterior a errores 422 y 409');
    check($oldResult['data'] === $updated['data'], 'Las ediciones rechazadas dejan intacta la fila');

    $newEmail = "gestion-{$suffix}-editado@example.test";
    $outside = expectStatus(
        request($enabled, 'PUT', $target, ['name' => 'Fuera Del Filtro', 'email' => $newEmail]),
        200,
        'PUT cambia nombre y correo y quita el telefono omitido'
    );
    check($outside['data']['phone'] === null, 'Telefono opcional omitido se guarda como NULL');
    $newResult = expectStatus(request($enabled, 'GET', ['search' => $newEmail]), 200, 'Busqueda despues de editar');
    check($newResult['data']['contacts'] === [$outside['data']], 'Busqueda devuelve los cambios persistidos');
    $filtered = expectStatus(request($enabled, 'GET', $filter), 200, 'Peticion de pagina previa tras editar fuera del filtro');
    check(
        $filtered['data']['page'] === 1 && $filtered['data']['total'] === 8,
        'La edicion fuera del filtro reduce el total y corrige la pagina'
    );

    expectStatus(
        request($enabled, 'PUT', $target, ['name' => "{$search} Restaurado", 'email' => $newEmail, 'phone' => null]),
        200,
        'El contacto vuelve al filtro conservando el orden original'
    );

    $removed = expectStatus(request($enabled, 'DELETE', $target), 200, 'Eliminacion de la ultima fila de la pagina');
    check($removed['data']['id'] === $first['id'], 'DELETE confirma el ID eliminado');
    expectStatus(request($enabled, 'DELETE', $target), 404, 'Borrado repetido devuelve 404');
    expectStatus(request($enabled, 'GET', $target), 404, 'Eliminacion persiste al volver a consultar');
    expectStatus(request($enabled, 'PUT', $target, $originalFields), 404, 'PUT sobre contacto inexistente devuelve 404');
    $after = expectStatus(request($enabled, 'GET', $filter), 200, 'Listado posterior a eliminacion');
    check(
        $after['data']['page'] === 1
        && $after['data']['total'] === 8
        && $after['data']['totalPages'] === 1
        && count($after['data']['contacts']) === 8
        && !in_array($first['id'], array_column($after['data']['contacts'], 'id'), true),
        'El borrado pagina al ultimo resultado valido y mantiene ocho filas'
    );

    if ($withoutDatabase !== null) {
        $invalid = ['name' => '123', 'email' => 'analia@demdsd,.com', 'phone' => '0912'];
        $invalidRequests = [
            ['POST', [], $invalid, ['name', 'email', 'phone']],
            ['PUT', ['id' => 1], $invalid, ['name', 'email', 'phone']],
            ['GET', ['search' => str_repeat('á', 151)], null, ['search']],
        ];

        foreach ($invalidRequests as [$method, $query, $body, $fields]) {
            $response = expectStatus(
                request($withoutDatabase, $method, $query, $body),
                422,
                "{$method} inválido se valida sin MySQL"
            );
            check(array_keys($response['errors'] ?? []) === $fields, "{$method} identifica los campos sin MySQL");
        }

        $unavailable = expectStatus(request($withoutDatabase, 'GET'), 500, 'Una consulta válida sí requiere MySQL');
        check(
            $unavailable === ['success' => false, 'message' => 'Ocurrió un error interno.'],
            'Un fallo real de conexión conserva el error genérico'
        );
    }

    echo PHP_EOL . 'All contact management HTTP checks passed.' . PHP_EOL;
} finally {
    foreach ($ids as $id) {
        try {
            $cleanup = request($enabled, 'DELETE', ['id' => $id]);
            if (!in_array($cleanup['status'], [200, 404], true)) {
                throw new RuntimeException("HTTP {$cleanup['status']}");
            }
        } catch (Throwable $exception) {
            fwrite(STDERR, "Limpieza del contacto {$id}: {$exception->getMessage()}" . PHP_EOL);
        }
    }
}
