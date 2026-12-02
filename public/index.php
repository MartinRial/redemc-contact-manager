<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Gestión de contactos | RedEMC</title>

    <link rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">

    <link rel="stylesheet" href="/assets/css/styles.css">
</head>

<body class="bg-light">

    <header class="navbar navbar-dark bg-dark">
        <div class="container">
            <span class="navbar-brand">
                RedEMC | Contact Manager
            </span>
        </div>
    </header>

    <main class="container py-5">

        <section class="mb-4">
            <h1 class="h2">Gestión de contactos</h1>
            <p class="text-secondary">
                Registrá y consultá tus contactos desde un único lugar.
            </p>
        </section>

        <div class="row g-4">

            <!-- Formulario de registro -->

            <section class="col-12 col-lg-4">

                <div class="card border-0 shadow-sm">
                    <div class="card-body p-4">

                        <h2 class="h5 mb-4">Nuevo contacto</h2>

                        <div id="form-message"
                             role="status"
                             aria-live="polite"></div>

                        <form id="contact-form" method="post" novalidate>

                            <div class="mb-3">
                                <label for="name" class="form-label">
                                    Nombre *
                                </label>

                                <input type="text"
                                       class="form-control"
                                       id="name"
                                       name="name"
                                       maxlength="150"
                                       autocomplete="name"
                                       placeholder="Ej. María Pérez"
                                       aria-describedby="name-error"
                                       required>

                                <div id="name-error"
                                     class="invalid-feedback"></div>
                            </div>

                            <div class="mb-3">
                                <label for="email" class="form-label">
                                    Correo electrónico *
                                </label>

                                <input type="email"
                                       class="form-control"
                                       id="email"
                                       name="email"
                                       maxlength="254"
                                       autocomplete="email"
                                       placeholder="nombre@ejemplo.com"
                                       aria-describedby="email-error"
                                       required>

                                <div id="email-error"
                                     class="invalid-feedback"></div>
                            </div>

                            <div class="mb-3">
                                <label for="phone" class="form-label">
                                    Teléfono
                                </label>

                                <input type="tel"
                                       class="form-control"
                                       id="phone"
                                       name="phone"
                                       maxlength="9"
                                       inputmode="numeric"
                                       autocomplete="tel-national"
                                       placeholder="099123456"
                                       aria-describedby="phone-help phone-error">

                                <div id="phone-help" class="form-text">
                                    Opcional. Nueve dígitos, comenzando por 09.
                                </div>

                                <div id="phone-error"
                                     class="invalid-feedback"></div>
                            </div>

                            <button type="submit"
                                    id="submit-button"
                                    class="btn btn-primary w-100"
                                    disabled>
                                Registrar contacto
                            </button>

                            <p class="small text-secondary mt-3 mb-0">
                                * Campos obligatorios
                            </p>

                        </form>

                    </div>
                </div>

            </section>

            <!-- Listado de contactos -->

            <section class="col-12 col-lg-8">

                <div class="card border-0 shadow-sm">
                    <div class="card-body p-4">

                        <div class="d-flex justify-content-between
                                    align-items-center mb-4">

                            <h2 class="h5 mb-0">Contactos registrados</h2>

                            <span id="contact-count"
                                  class="text-secondary small">
                                —
                            </span>

                        </div>

                    <div class="mb-3">

    <label for="contact-search" class="form-label">
        Buscar contactos
    </label>

    <input type="search"
           id="contact-search"
           class="form-control"
           placeholder="Buscar por nombre o correo..."
           maxlength="150"
           autocomplete="off">

</div>

<div id="list-message"
     role="status"
     aria-live="polite"></div>

                        <div id="contacts-list">
                            <p class="text-secondary">
                                Los contactos se mostrarán aquí.
                            </p>
                        </div>

                        <nav class="d-flex justify-content-between
                                    align-items-center mt-4"
                             aria-label="Paginación de contactos">

                            <button type="button"
                                    id="previous-page"
                                    class="btn btn-outline-secondary btn-sm"
                                    disabled>
                                Anterior
                            </button>

                            <span id="page-info" class="small">
                                Página 1 de 1
                            </span>

                            <button type="button"
                                    id="next-page"
                                    class="btn btn-outline-secondary btn-sm"
                                    disabled>
                                Siguiente
                            </button>

                        </nav>

                    </div>
                </div>

            </section>

        </div>

    </main>

    <footer class="container text-center py-4">
        <p class="small text-secondary">
            RedEMC Contact Manager
        </p>
    </footer>

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>

    <script src="/assets/js/contacts.js"></script>

</body>
</html>