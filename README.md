
# RedEMC Contact Manager

Aplicación web de gestión de contactos desarrollada como parte de una prueba técnica de selección laboral para RedEMC.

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

### Detener los servicios

    docker compose down

Los datos permanecen almacenados en el volumen persistente de MySQL.

## API

Endpoint principal:

    /api/contacts/

| Método | Descripción |
|---|---|
| GET | Consultar contactos |
| POST | Registrar un contacto |

### Consultar contactos

    GET /api/contacts/?page=1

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

### Códigos de respuesta

| Código | Descripción |
|---|---|
| 200 | Consulta exitosa |
| 201 | Contacto registrado |
| 400 | Solicitud incorrecta |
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
- Límite de 8192 bytes para el cuerpo de las solicitudes POST.
- Validación temprana de solicitudes HTTP.
- Ocultación de errores internos en producción.
- Desactivación de la exposición de la versión de PHP.
- Cabeceras Content-Type, X-Content-Type-Options y Cache-Control.
- Base de datos local sin puerto publicado.

## Robustez y experiencia de usuario

Las operaciones de consulta y registro se gestionan de manera independiente.

Si un contacto se registra correctamente, pero falla la actualización posterior del listado, el contacto confirmado permanece visible y el usuario puede reintentar la consulta.

También se implementaron:

- Timeout de 10 segundos para consultas GET.
- Timeout de 15 segundos para solicitudes POST.
- Prevención de envíos simultáneos desde el formulario.
- Debounce de 350 milisegundos en el buscador.
- Cancelación de consultas anteriores.
- Conservación de los datos ante resultados de registro inciertos.

## Pruebas

El proyecto incluye pruebas unitarias y de integración para verificar:

- Validaciones de contactos.
- Persistencia mediante MySQL.
- Registro y unicidad.
- Búsqueda.
- Paginación.

Durante la segunda auditoría técnica se obtuvieron los siguientes resultados:

| Comprobaciones | Resultado |
|---|---:|
| Tests PHP exitosos | 60/60 |
| Comprobaciones totales | 118 |
| Comprobaciones exitosas | 113 |
| Comprobaciones fallidas | 5 |

La auditoría incluyó pruebas HTTP, concurrencia, persistencia, comportamiento ante fallos de red y pruebas de interfaz en Chrome y Edge.

Las pruebas de integración deben ejecutarse sobre una base de datos de prueba aislada.

## Despliegue

Plataforma prevista: Railway.

La estrategia de despliegue contempla dos servicios independientes:

- Aplicación PHP y Apache construida mediante Dockerfile.
- Base de datos MySQL con almacenamiento persistente.

La aplicación se conectará a MySQL mediante variables de entorno y comunicación privada entre servicios.

El esquema database/schema.sql deberá inicializarse en la base de datos de destino.

La URL pública y los pasos definitivos de despliegue se incorporarán después de verificar el funcionamiento en Railway.

## Limitaciones y mejoras futuras

Por tratarse de una aplicación de demostración, no se implementó autenticación ni limitación de frecuencia de solicitudes.

Se recomienda utilizar exclusivamente datos ficticios.

Como posibles mejoras futuras se consideran:

- Rate limiting.
- Mayor cobertura automatizada de pruebas de interfaz.
- Mejoras adicionales de accesibilidad.
- Automatización de pruebas mediante CI/CD.
- Reconciliación directa del listado ante resultados de registro inciertos.

## Uso de inteligencia artificial

El proceso de utilización de herramientas de inteligencia artificial, las decisiones técnicas y los aprendizajes obtenidos se documentan en PROCESO_IA.md.
