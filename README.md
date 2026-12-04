# RedEMC Contact Manager

**[Abrir la demostración en Railway](https://redemc-contact-manager-production-145ee654.up.railway.app/)**

Aplicación web de gestión de contactos desarrollada para la prueba técnica de selección de RedEMC. Permite registrar, consultar, buscar, editar y eliminar contactos sin recargar la página.

La demo es pública, se comparte entre visitantes y tiene habilitada la edición y la eliminación. **Usá únicamente datos ficticios.**

## Cómo evaluar la demostración

1. Registrá un contacto ficticio, por ejemplo **María Pérez** con un correo de prueba que todavía no exista. El teléfono es opcional. Al guardar, el contacto aparece al comienzo del listado sin recargar la página.
2. Buscalo por nombre o correo y recargá la página para comprobar que sigue guardado. El listado se ordena del contacto más reciente al más antiguo y muestra hasta ocho por página.
3. Editá el contacto y confirmá el cambio en el listado. En el modal, **Guardar cambios** se habilita cuando se modifica un valor. Después podés eliminar el contacto desde el diálogo de confirmación.

El formulario muestra errores junto al campo correspondiente y conserva los datos ingresados. El correo sugiere `gmail.com`, `hotmail.com` y `outlook.com` después de escribir `@` y permite ingresar cualquier otro dominio válido. El alta incluye un botón para limpiar el formulario.

## Ejecución local

Necesitás Git, Docker y Docker Compose v2.

```bash
git clone https://github.com/MartinRial/redemc-contact-manager.git
cd redemc-contact-manager
```

Copiá [`.env.example`](.env.example) a `.env` con `Copy-Item .env.example .env` en PowerShell o `cp .env.example .env` en Linux y macOS. Definí `DB_PASSWORD` y `DB_ROOT_PASSWORD` para tu instancia local. Para probar la edición y la eliminación, establecé `CONTACT_MANAGEMENT_ENABLED=true`.

```bash
docker compose up -d --build --wait
docker compose ps
```

Abrí [la aplicación local](http://localhost:8088/). Compose inicia PHP con Apache y MySQL 8.4. La primera vez que se crea el volumen de MySQL, se ejecuta [`database/schema.sql`](database/schema.sql).

Si cambiás la habilitación de edición y eliminación, aplicá el cambio con `docker compose up -d app` y recargá la página. Para detener los servicios y conservar los datos del volumen, ejecutá `docker compose down`.

## Validaciones

| Campo | Reglas |
| --- | --- |
| Nombre | Obligatorio. Solo letras y espacios, incluidas las tildes y la ñ. Hasta 150 caracteres. |
| Correo electrónico | Obligatorio. Formato válido, hasta 254 bytes y único sin distinguir mayúsculas de minúsculas. |
| Teléfono | Opcional. Nueve dígitos, comienza por `09` y debe ser único cuando se informa. |

La interfaz valida antes de enviar. El backend aplica las reglas definitivas y MySQL impone las restricciones de unicidad incluso ante escrituras concurrentes.

## Tecnologías y arquitectura

La interfaz usa HTML, CSS, Bootstrap 5.3, Bootstrap Icons y jQuery para las solicitudes AJAX. El servidor usa PHP 8.4, Apache, Composer con autoload PSR-4 y PDO para acceder a MySQL.

| Directorio | Responsabilidad |
| --- | --- |
| [`public/`](public/) | Interfaz y punto de entrada de la API. |
| [`src/Http/`](src/Http/) | Controlador que adapta las entradas y serializa los resultados. |
| [`src/Application/`](src/Application/) | Casos de uso, validación y comprobaciones de unicidad. |
| [`src/Domain/`](src/Domain/) | Entidad `Contact`, contrato del repositorio y excepciones de dominio. |
| [`src/Infrastructure/`](src/Infrastructure/) | Conexión PDO y repositorio MySQL. |

Los casos de uso reciben un `ContactRepositoryInterface`. El punto de entrada HTTP les inyecta la implementación `MySqlContactRepository`, lo que permite probar la lógica de aplicación con otro repositorio.

## API HTTP

| Método y ruta | Éxito | Contenido de `data` |
| --- | ---: | --- |
| `GET /api/contacts/` | `200` | Listado y paginación. |
| `GET /api/contacts/?id=N` | `200` | Contacto consultado. |
| `POST /api/contacts/` | `201` | Contacto registrado. |
| `PUT /api/contacts/?id=N` | `200` | Contacto actualizado. |
| `DELETE /api/contacts/?id=N` | `200` | ID eliminado en `data.id`. |

Para listar o buscar, usá `GET /api/contacts/?page=1&search=Maria`. `page` empieza en 1 y `search` es opcional. El listado devuelve `contacts`, `page`, `pageSize`, `total` y `totalPages`. Un contacto se representa con `id`, `name`, `email`, `phone` y `createdAt`.

`POST` y `PUT` reciben `Content-Type: application/json` y un objeto de hasta 8192 bytes.

```json
{
  "name": "María Pérez",
  "email": "maria@example.com",
  "phone": ""
}
```

`PUT` conserva el ID y la fecha de alta, y devuelve `200` aunque los valores sean iguales. Omitir el teléfono o enviar `null` o `""` lo deja sin asignar. `DELETE` se envía con el cuerpo vacío.

Las respuestas exitosas incluyen `success: true` y `data`. Las escrituras exitosas también incluyen `message`. Los errores devuelven `success: false` y `message`, con `errors` por campo para validación o duplicados.

| Código | Significado |
| --- | --- |
| `400` | Solicitud incorrecta, por ejemplo JSON mal formado. |
| `403` | Edición y eliminación deshabilitadas. |
| `404` | Contacto inexistente. |
| `405` | Método no admitido para la ruta. |
| `409` | Correo o teléfono duplicado. |
| `413` | Cuerpo de solicitud demasiado grande. |
| `415` | Tipo de contenido no admitido. |
| `422` | Datos o parámetros inválidos. |
| `500` | Error interno con mensaje genérico. |

### Disponibilidad de edición y eliminación

Solo el valor exacto `CONTACT_MANAGEMENT_ENABLED=true` habilita las acciones en la interfaz y los métodos `PUT` y `DELETE` en la API. Con la variable ausente o en `false`, `GET` y `POST` siguen disponibles. La configuración local viene en `false`. La demo pública la tiene habilitada para evaluar el CRUD completo y cualquier visitante puede editar o eliminar contactos.

## Despliegue en Railway

La demo usa dos servicios en el mismo proyecto y entorno. El servicio web ejecuta PHP 8.4 con Apache. El servicio MySQL conserva los datos en un volumen persistente y la aplicación se conecta por red privada.

1. Vinculá el servicio web al repositorio de GitHub. Railway construye la aplicación con el [`Dockerfile`](Dockerfile) de la raíz, que instala `pdo_mysql` y configura Apache para servir `public/`. [Dockerfiles en Railway](https://docs.railway.com/builds/dockerfiles)
2. Agregá el servicio MySQL al mismo entorno. Configurá las variables del servicio web con las referencias de la tabla. Reemplazá `MySQL` por el nombre del servicio si es distinto. [MySQL en Railway](https://docs.railway.com/databases/mysql)
3. Ejecutá [`database/schema.sql`](database/schema.sql) en la base de destino con un cliente MySQL autorizado. En Railway este paso se realiza por separado. El montaje automático del esquema está definido para Compose en local.
4. Generá el dominio público HTTPS para el servicio web y asocialo al puerto `80` de Apache. [Dominios en Railway](https://docs.railway.com/networking/domains/working-with-domains)

| Variable del servicio web | Valor o referencia |
| --- | --- |
| `DB_HOST` | `${{MySQL.MYSQLHOST}}` |
| `DB_PORT` | `${{MySQL.MYSQLPORT}}` |
| `DB_NAME` | `${{MySQL.MYSQLDATABASE}}` |
| `DB_USER` | `${{MySQL.MYSQLUSER}}` |
| `DB_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
| `CONTACT_MANAGEMENT_ENABLED` | `true` en la demo pública para evaluar edición y eliminación. |

## Manejo de errores y alcance de la demo

- Las consultas tienen un límite de 10 segundos y las escrituras de 15 segundos. El buscador espera 350 ms y cancela las consultas anteriores.
- La interfaz comprueba la respuesta de la API antes de confirmar una escritura. Si esta se confirmó pero falla la consulta posterior, conserva el cambio confirmado en la vista y ofrece reintentar la lectura. Cuando el resultado es incierto, mantiene el borrador o el diálogo y deja el reenvío a decisión del usuario.
- La edición y la eliminación mantienen el filtro activo. Si una eliminación deja vacía la página actual, el listado ajusta la paginación.
- PDO usa consultas preparadas. La API registra los errores internos en el servidor y devuelve mensajes genéricos al cliente. Las credenciales se configuran en el entorno.
- La demo carece de autenticación y limitación de frecuencia. Las eliminaciones son definitivas y, si dos personas editan el mismo contacto a la vez, prevalece la última actualización. Bootstrap, Bootstrap Icons y jQuery se cargan desde CDN.

## Pruebas

Durante la estabilización local se aprobaron **397 de 398 comprobaciones**. Fueron 359 de 360 comprobaciones comparables con la auditoría anterior y 38 de 38 regresiones nuevas. El total incluye las 142 comprobaciones aprobadas de las siete suites PHP. El único caso fallido fue exploratorio y corresponde a un nombre con tilde representada mediante un carácter Unicode combinante. La revisión de interfaz se realizó en Chrome y Edge, con tamaños de escritorio y móvil.

### Ejecutar las siete suites PHP

Ejecutá este bloque en PowerShell desde la raíz del repositorio. Crea un proyecto Compose descartable con un volumen MySQL vacío y tres instancias web sin puertos publicados. Dos comparten la base de pruebas con gestión habilitada y deshabilitada. La tercera valida el comportamiento cuando MySQL no está disponible.

```powershell
$qaProject = 'redemc-qa-' + [Guid]::NewGuid().ToString('N').Substring(0, 8)
$qaEnv = Join-Path ([System.IO.Path]::GetTempPath()) "$qaProject.env"
$qaOn = "${qaProject}-on"
$qaOff = "${qaProject}-off"
$qaNoDb = "${qaProject}-sin-db"

@'
DB_NAME=redemc_qa
DB_USER=redemc_qa
DB_PASSWORD=local_qa_app_only
DB_ROOT_PASSWORD=local_qa_root_only
'@ | Set-Content -LiteralPath $qaEnv -Encoding ascii

docker compose -p $qaProject --env-file $qaEnv up -d --wait db
docker compose -p $qaProject --env-file $qaEnv build app
docker compose -p $qaProject --env-file $qaEnv run -d --no-deps --name $qaOn -e CONTACT_MANAGEMENT_ENABLED=true app
docker compose -p $qaProject --env-file $qaEnv run -d --no-deps --name $qaOff -e CONTACT_MANAGEMENT_ENABLED=false app
docker compose -p $qaProject --env-file $qaEnv run -d --no-deps --name $qaNoDb -e DB_HOST=127.0.0.1 -e CONTACT_MANAGEMENT_ENABLED=true app
docker cp tests "${qaOn}:/tmp/redemc-tests"

docker exec $qaOn php /tmp/redemc-tests/Unit/ContactValidatorTest.php
docker exec $qaOn php /tmp/redemc-tests/Integration/ContactManagementTest.php
docker exec $qaOn php /tmp/redemc-tests/Integration/ContactSearchTest.php
docker exec $qaOn php /tmp/redemc-tests/Integration/CreateContactTest.php
docker exec $qaOn php /tmp/redemc-tests/Integration/ListContactsTest.php
docker exec $qaOn php /tmp/redemc-tests/Integration/MySqlContactRepositoryTest.php
docker exec $qaOn php /tmp/redemc-tests/Http/ContactManagementTest.php "http://$qaOn" "http://$qaOff" "http://$qaNoDb"
```

Cada comprobación exitosa imprime `PASS`. Ejecutá las suites en el orden mostrado. Cada comando `docker exec` debe terminar con código de salida 0, que podés consultar con `$LASTEXITCODE` inmediatamente después. La tercera URL de la suite HTTP permite incluir las comprobaciones sin base de datos.

En la misma sesión, eliminá los recursos descartables cuando termines.

```powershell
docker rm -f $qaOn $qaOff $qaNoDb
docker compose -p $qaProject --env-file $qaEnv down --volumes
Remove-Item -LiteralPath $qaEnv
```

### Pruebas de interfaz

Los scripts de [`tests/Frontend/`](tests/Frontend/) se ejecutan desde la consola del navegador. Abrí una instancia local de prueba con la gestión habilitada y seguí las instrucciones al inicio de cada archivo. Ejecutá un script a la vez y recargá la página entre pruebas.

## Uso de inteligencia artificial

Las herramientas utilizadas, las decisiones técnicas y los aprendizajes del desarrollo se documentan en [`PROCESO_IA.md`](PROCESO_IA.md).
