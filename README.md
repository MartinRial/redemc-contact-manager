
# RedEMC Contact Manager

Aplicación web de gestión de contactos desarrollada como parte de una prueba técnica de selección laboral para RedEMC.

[Abrir la demostración pública en Railway](https://redemc-contact-manager-production-145ee654.up.railway.app/).
Usá únicamente datos ficticios. La demo y la rama de trabajo local pueden corresponder a versiones distintas.

Permite registrar, consultar y buscar contactos de manera dinámica, sin recargar la página, mediante una interfaz responsive y una API desarrollada en PHP.

## Funcionalidades

- Registro de contactos mediante AJAX.
- Validaciones del lado del cliente y del servidor.
- Prevención de correos electrónicos y teléfonos duplicados.
- Listado ordenado por fecha de registro descendente.
- Paginación dinámica de ocho contactos.
- Búsqueda por nombre y correo electrónico.
- Manejo de errores de conexión y tiempos de espera.
- Recuperación ante fallos de sincronización del listado.
- Interfaz responsive y accesible.
- Edición y eliminación de contactos habilitables en el entorno local.

## Tecnologías utilizadas

| Tecnología | Propósito |
|---|---|
| HTML5 | Estructura semántica |
| CSS3 | Estilos personalizados |
| Bootstrap 5.3 | Interfaz responsive |
| Bootstrap Icons | Iconografía |
| JavaScript | Comportamiento del cliente |
| jQuery | Manipulación del DOM y AJAX |
| PHP 8.4 | Backend y API |
| MySQL 8.4 | Persistencia de datos |
| PDO | Acceso a la base de datos |
| Composer | Autoloading PSR-4 |
| Docker | Entornos reproducibles |
| Docker Compose | Orquestación local |
| Git | Control de versiones |

## Arquitectura

El proyecto utiliza una arquitectura por capas orientada a la separación de responsabilidades, mantenibilidad y facilidad de prueba.

### Domain

Contiene la entidad Contact, el contrato del repositorio y las excepciones relacionadas con el dominio.

### Application

Contiene los casos de uso y las validaciones necesarias para ejecutar las operaciones de la aplicación.

### Infrastructure

Contiene la implementación de persistencia mediante MySQL y la configuración de la conexión utilizando PDO.

### Http

Contiene el controlador responsable de coordinar las solicitudes con los casos de uso.

La implementación aplica principios de separación de responsabilidades, inversión de dependencias e inyección de dependencias.

## Estructura del proyecto

    redemc-contact-manager/
    ├── config/
    ├── database/
    │   └── schema.sql
    ├── public/
    │   ├── api/
    │   ├── assets/
    │   │   ├── css/
    │   │   └── js/
    │   └── index.php
    ├── src/
    │   ├── Application/
    │   ├── Domain/
    │   ├── Http/
    │   └── Infrastructure/
    ├── tests/
    │   ├── Frontend/
    │   ├── Http/
    │   ├── Integration/
    │   └── Unit/
    ├── .env.example
    ├── composer.json
    ├── composer.lock
    ├── compose.yaml
    ├── Dockerfile
    ├── PROCESO_IA.md
    └── README.md

## Instalación y ejecución local

### Requisitos

- Git.
- Docker.
- Docker Compose.

No es necesario instalar PHP, Apache, Composer ni MySQL directamente en el sistema operativo.

### 1. Clonar el repositorio

    git clone https://github.com/MartinRial/redemc-contact-manager.git
    cd redemc-contact-manager

### 2. Configurar las variables de entorno

En Windows PowerShell:

    Copy-Item .env.example .env

Configurar las credenciales correspondientes en el archivo .env.

Este archivo está excluido del control de versiones.

### 3. Construir e iniciar los contenedores

    docker compose up -d --build

### 4. Verificar los servicios

    docker compose ps

### 5. Acceder a la aplicación

http://localhost:8088/

El esquema de la base de datos se inicializa automáticamente al crear un volumen MySQL vacío.

### Probar edición y eliminación en local

En el `.env` local, usar `CONTACT_MANAGEMENT_ENABLED=true` y ejecutar `docker compose up -d app` para aplicar el cambio. Usar una base de pruebas y contactos ficticios, ya que la eliminación es permanente.

1. Abrir la aplicación y registrar un contacto ficticio.
2. Pulsar **Editar**, cambiar el nombre o el correo y guardar. Buscar el valor nuevo y recargar la página para comprobar que se guardó.
3. Pulsar **Eliminar**, cancelar una vez y comprobar que el contacto sigue visible. Volver a abrir el diálogo y confirmar la eliminación.
4. Con nueve contactos, eliminar el único contacto de la segunda página y verificar que el listado vuelve a la primera manteniendo el filtro activo.
5. Volver a `CONTACT_MANAGEMENT_ENABLED=false`, ejecutar `docker compose up -d app` y recargar. El listado y el alta siguen disponibles y desaparecen las acciones de gestión.

### Detener los servicios

    docker compose down

Los datos permanecen almacenados en el volumen persistente de MySQL.

## API

Endpoint principal:

    /api/contacts/

| Método y recurso | Código de éxito | Contenido de `data` |
|---|---:|---|
| `GET /api/contacts/` | 200 | Listado y metadatos de paginación |
| `POST /api/contacts/` | 201 | Contacto registrado |
| `GET /api/contacts/?id=N` | 200 | Contacto consultado |
| `PUT /api/contacts/?id=N` | 200 | Contacto editado |
| `DELETE /api/contacts/?id=N` | 200 | Objeto con el ID eliminado |

Las respuestas JSON incluyen `success`. Las exitosas incluyen `data`, con `message` adicional en las escrituras. Los errores incluyen `message` y pueden identificar campos en `errors`. Un contacto contiene `id`, `name`, `email`, `phone` y `createdAt`.

### Consultar contactos

    GET /api/contacts/?page=1

El listado devuelve `contacts`, `page`, `pageSize`, `total` y `totalPages`. Cada página contiene hasta ocho contactos, ordenados por fecha de alta e ID descendentes.

### Buscar contactos

    GET /api/contacts/?page=1&search=Maria

### Registrar un contacto

    POST /api/contacts/
    Content-Type: application/json

    {
        "name": "María Pérez",
        "email": "maria@example.com",
        "phone": ""
    }

### Editar o eliminar un contacto

`PUT` recibe un objeto `application/json` con el mismo formato que el alta y devuelve el contacto editado. El nombre y el correo son obligatorios. Un teléfono omitido, vacío o `null` quita el teléfono. El ID y la fecha de alta se conservan, incluso al guardar sin cambios.

`DELETE` se envía sin cuerpo y devuelve `200` con el ID en `data.id`. Si el contacto ya se eliminó, una segunda solicitud devuelve `404`.

La consulta por ID sigue disponible con la gestión deshabilitada.

### Códigos de respuesta

| Código | Descripción |
|---|---|
| 200 | Consulta, edición o eliminación exitosa |
| 201 | Contacto registrado |
| 400 | Solicitud incorrecta |
| 403 | Edición y eliminación deshabilitadas |
| 404 | Contacto inexistente |
| 405 | Método no permitido |
| 409 | Contacto duplicado |
| 413 | Solicitud demasiado grande |
| 415 | Tipo de contenido no admitido |
| 422 | Error de validación |
| 500 | Error interno |

## Seguridad e integridad de datos

Se implementaron las siguientes medidas:

- Consultas preparadas mediante PDO.
- Validación de datos en el backend.
- Restricciones UNIQUE en MySQL.
- Renderizado de contenido dinámico mediante operaciones de texto.
- Credenciales mediante variables de entorno.
- Límite de 8192 bytes para el cuerpo JSON de las solicitudes POST y PUT.
- Validación temprana de solicitudes HTTP.
- Ocultación de errores internos en producción.
- Desactivación de la exposición de la versión de PHP.
- Cabeceras Content-Type, X-Content-Type-Options y Cache-Control.
- Base de datos local sin puerto publicado.

Solo el valor exacto `true` en `CONTACT_MANAGEMENT_ENABLED` habilita `PUT` y `DELETE`. Con la variable ausente, en `false` o con otro valor, la API responde `403` a las operaciones de gestión. GET y POST siguen disponibles. La variable controla la disponibilidad de la función para toda la instancia. Mantenerla en `false` en el servicio público, donde el acceso es anónimo.

## Robustez y experiencia de usuario

Las operaciones de consulta y registro se gestionan de manera independiente.

Si un contacto se registra correctamente, pero falla la actualización posterior del listado, el contacto confirmado permanece visible y el usuario puede reintentar la consulta.

También se implementaron:

- Timeout de 10 segundos para consultas GET.
- Timeout de 15 segundos para solicitudes POST, PUT y DELETE.
- Prevención de escrituras simultáneas desde la interfaz.
- Debounce de 350 milisegundos en el buscador.
- Cancelación de consultas anteriores.
- Conservación de los datos ante resultados de registro inciertos.

La edición y la eliminación conservan el filtro activo. Si falla la consulta después de una operación confirmada, el listado conserva el cambio y ofrece un reintento de lectura. Si se pierde la confirmación de una edición o eliminación, se puede verificar el estado del contacto por ID. La interfaz conserva el borrador mientras el resultado sea incierto y deja cualquier reenvío a decisión del usuario.

## Pruebas

### Ejecutar las siete suites PHP

Ejecutá estos comandos en PowerShell desde la raíz del proyecto. Crean un proyecto Compose con nombre único y un volumen MySQL vacío. Las instancias con la gestión habilitada y deshabilitada comparten esa base descartable. Una tercera instancia apunta a sí misma, donde MySQL no está disponible, y comprueba las validaciones independientes de la base. Los servicios quedan en la red interna de Docker.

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

Cada comprobación aprobada imprime `PASS`. Cada suite debe terminar con código de salida 0. Ejecutalas en orden sobre la base nueva. La suite HTTP crea contactos ficticios y los retira al terminar. Su tercera URL es opcional y permite incluir los casos de MySQL no disponible.

Al finalizar, eliminá solo los contenedores y el volumen de ese proyecto de pruebas.

```powershell
docker rm -f $qaOn $qaOff $qaNoDb
docker compose -p $qaProject --env-file $qaEnv down --volumes
Remove-Item -LiteralPath $qaEnv
```

Las pruebas de interfaz están en [`tests/Frontend/`](tests/Frontend/). Las instrucciones al inicio de cada archivo indican cómo ejecutarlo desde la consola del navegador en una instancia local. Para los escenarios de edición, usá una instancia de prueba con la gestión habilitada.

## Configuración de Railway

La demo pública se enlaza al inicio. Su versión se identifica mediante el commit que figura en el historial de despliegues de Railway. Esta configuración describe los servicios, variables y pasos que requiere el repositorio.

1. Configurá el repositorio GitHub como origen del servicio web y usá el [Dockerfile](Dockerfile) de la raíz. La imagen instala PDO MySQL, sirve `public/` con Apache y escucha en el puerto `80`. Asociá el dominio público al puerto `80` del servicio web. [Dockerfiles en Railway](https://docs.railway.com/builds/dockerfiles) · [Dominios y puertos](https://docs.railway.com/networking/domains/working-with-domains)
2. Usá un servicio MySQL con almacenamiento persistente dentro del mismo proyecto y entorno, accesible por red privada. Asigná en el servicio web las variables de la tabla. Usá referencias al servicio MySQL para que Railway resuelva los valores sin publicarlos. [MySQL en Railway](https://docs.railway.com/databases/mysql) · [Red privada de Railway](https://docs.railway.com/networking/private-networking)
3. Inicializá la base de destino con [`database/schema.sql`](database/schema.sql) desde un cliente MySQL autorizado. El montaje automático de ese archivo en [`compose.yaml`](compose.yaml) corresponde al primer inicio del volumen local. La inicialización en Railway se realiza por separado.
4. Conservá `CONTACT_MANAGEMENT_ENABLED=false` en el servicio público. Para verificar una entrega, contrastá el commit del despliegue con el código presentado y probá el alta y el listado con un contacto ficticio.

| Variable del servicio web | Valor o referencia |
|---|---|
| `DB_HOST` | `MYSQLHOST` del servicio MySQL, mediante su host privado |
| `DB_PORT` | `MYSQLPORT` del servicio MySQL |
| `DB_NAME` | `MYSQLDATABASE` |
| `DB_USER` | `MYSQLUSER` |
| `DB_PASSWORD` | `MYSQLPASSWORD` |
| `CONTACT_MANAGEMENT_ENABLED` | `false` |

Por ejemplo, si el servicio se llama `MySQL`, una referencia privada es `${{MySQL.MYSQLHOST}}`. Usá el nombre real del servicio en las referencias.

## Limitaciones de la demo

- Alta y consulta son públicas. La aplicación carece de autenticación y limitación de frecuencia. Usá datos ficticios y conservá la gestión apagada en entornos públicos.
- Las eliminaciones son definitivas. Entre ediciones simultáneas de un mismo contacto prevalece la última que se guarda.
- Si se pierde la respuesta de un alta, la interfaz conserva el formulario. Consultá el listado antes de decidir si repetís la operación.
- Las versiones de Bootstrap, Bootstrap Icons y jQuery se cargan desde CDN. La interfaz depende de que esos recursos estén disponibles.
- La cobertura de navegador de la auditoría local incluye Chrome y Edge, ambos basados en Chromium.

## Uso de inteligencia artificial

El proceso de utilización de herramientas de inteligencia artificial, las decisiones técnicas y los aprendizajes obtenidos se documentan en [PROCESO_IA.md](PROCESO_IA.md).
