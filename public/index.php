<?php $contactManagementEnabled = getenv('CONTACT_MANAGEMENT_ENABLED') === 'true'; ?>
<!DOCTYPE html>
<html lang="es">

<head>

    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">

    <meta name="description"
          content="Aplicación de registro y consulta de contactos.">

    <title>Gestión de contactos | RedEMC</title>

    <!-- Bootstrap -->

    <link rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">

    <!-- Bootstrap Icons -->

    <link rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/font/bootstrap-icons.min.css">

    <!-- Estilos personalizados -->

    <link rel="stylesheet" href="/assets/css/styles.css?v=6">

</head>

<body>

    <!-- Encabezado -->

    <header class="navbar navbar-dark">

        <div class="container">

            <div class="navbar-brand d-flex align-items-center gap-3">

                <span class="brand-icon">
                    <i class="bi bi-person-lines-fill"
                       aria-hidden="true"></i>
                </span>

                <div>
                    <span class="brand-name">RedEMC</span>
                    <span class="brand-separator">|</span>
                    <span class="brand-description">
                        Contact Manager
                    </span>
                </div>

            </div>

            <span class="demo-label">
                <i class="bi bi-code-slash"
                   aria-hidden="true"></i>
                Demo
            </span>

        </div>

    </header>

    <main class="container main-content">

        <!-- Título principal -->

        <section class="page-heading">

            <h1>Gestión de contactos</h1>

            <p>
                Registrá y consultá tus contactos desde un único lugar.
            </p>

        </section>

        <div class="row g-4 align-items-start">

            <!-- Formulario de registro -->

            <section class="col-12 col-lg-4"
                     aria-labelledby="form-title">

                <div class="card panel-card">

                    <div class="card-body p-4">

                        <div class="panel-heading">

                            <span class="section-icon">
                                <i class="bi bi-person-plus"
                                   aria-hidden="true"></i>
                            </span>

                            <div>

                                <h2 id="form-title">
                                    Nuevo contacto
                                </h2>

                                <p>
                                    Completá los datos del contacto.
                                </p>

                            </div>

                            <button type="button"
                                    id="clear-contact-form"
                                    class="btn btn-outline-secondary form-clear-button"
                                    title="Limpiar formulario"
                                    aria-label="Limpiar formulario"
                                    aria-controls="contact-form"
                                    disabled>
                                <i class="bi bi-eraser" aria-hidden="true"></i>
                            </button>

                        </div>

                        <div id="form-message"
                             role="status"
                             aria-live="polite"></div>

                        <form id="contact-form"
                              method="post"
                              novalidate>

                            <!-- Nombre -->

                            <div class="mb-3">

                                <label for="name"
                                       class="form-label">

                                    Nombre
                                    <span class="required-mark">*</span>

                                </label>

                                <div class="input-group has-validation">

                                    <span class="input-group-text">
                                        <i class="bi bi-person"
                                           aria-hidden="true"></i>
                                    </span>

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

                            </div>

                            <!-- Correo electrónico -->

                            <div class="mb-3">

                                <label for="email"
                                       class="form-label">

                                    Correo electrónico
                                    <span class="required-mark">*</span>

                                </label>

                                <div class="input-group has-validation">

                                    <span class="input-group-text">
                                        <i class="bi bi-envelope"
                                           aria-hidden="true"></i>
                                    </span>

                                    <input type="text"
                                           class="form-control"
                                           id="email"
                                           name="email"
                                           maxlength="254"
                                           autocomplete="email"
                                           inputmode="email"
                                           placeholder="nombre@ejemplo.com"
                                           role="combobox"
                                           aria-autocomplete="list"
                                           aria-expanded="false"
                                           aria-controls="email-domain-suggestions"
                                           aria-describedby="email-error"
                                           required>

                                    <div id="email-error"
                                         class="invalid-feedback"></div>

                                </div>

                                <ul id="email-domain-suggestions" class="email-domain-suggestions"
                                    role="listbox" aria-label="Dominios de correo sugeridos" hidden></ul>

                            </div>

                            <!-- Teléfono -->

                            <div class="mb-4">

                                <label for="phone"
                                       class="form-label">

                                    Teléfono

                                    <span class="optional-label">
                                        (opcional)
                                    </span>

                                </label>

                                <div class="input-group has-validation">

                                    <span class="input-group-text">
                                        <i class="bi bi-telephone"
                                           aria-hidden="true"></i>
                                    </span>

                                    <input type="tel"
                                           class="form-control"
                                           id="phone"
                                           name="phone"
                                           maxlength="9"
                                           inputmode="numeric"
                                           autocomplete="tel-national"
                                           placeholder="099123456"
                                           aria-describedby="phone-help phone-error">

                                    <div id="phone-error"
                                         class="invalid-feedback"></div>

                                </div>

                                <div id="phone-help"
                                     class="form-text">

                                    Nueve dígitos, comenzando por 09.

                                </div>

                            </div>

                            <!-- Botón de registro -->

                            <button type="submit"
                                    id="submit-button"
                                    class="btn btn-primary w-100"
                                    disabled>

                                Registrar contacto

                            </button>

                            <p class="required-note">

                                <span class="required-mark">*</span>
                                Campos obligatorios

                            </p>

                        </form>

                        <!-- Aviso de privacidad -->

                        <div class="demo-notice" role="note">

                            <i class="bi bi-info-circle"
                               aria-hidden="true"></i>

                            <div>

                                <strong>Aplicación de demostración</strong>

                                <p>
                                    Utilizá únicamente datos ficticios.
                                    No ingreses información personal real.
                                </p>

                            </div>

                        </div>

                    </div>

                </div>

            </section>

            <!-- Listado de contactos -->

            <section class="col-12 col-lg-8"
                     aria-labelledby="list-title">

                <div class="card panel-card">

                    <div class="card-body p-4">

                        <div class="panel-heading list-heading">

                            <div class="d-flex align-items-center gap-3">

                                <span class="section-icon">

                                    <i class="bi bi-people"
                                       aria-hidden="true"></i>

                                </span>

                                <div>

                                    <h2 id="list-title">
                                        Contactos registrados
                                    </h2>

                                    <p>
                                        Consultá los contactos disponibles.
                                    </p>

                                </div>

                            </div>

                            <span id="contact-count"
                                  class="contact-counter"
                                  role="status"
                                  aria-live="polite">

                                —

                            </span>

                        </div>

                        <!-- Buscador -->

                        <div class="mb-3">

                            <label for="contact-search"
                                   class="form-label">

                                Buscar contactos

                            </label>

                            <div class="input-group search-group">

                                <span class="input-group-text">

                                    <i class="bi bi-search"
                                       aria-hidden="true"></i>

                                </span>

                                <input type="search"
                                       id="contact-search"
                                       class="form-control"
                                       placeholder="Buscar por nombre o correo..."
                                       maxlength="150"
                                       autocomplete="off">

                            </div>

                        </div>

                        <!-- Estado de la consulta -->

                        <?php if ($contactManagementEnabled): ?>
                            <div id="management-message" role="status" aria-live="polite"></div>
                        <?php endif; ?>

                        <div id="list-message"
                             role="status"
                             aria-live="polite"></div>

                        <!-- Contactos -->

                        <div id="contacts-list">

                            <p class="text-secondary">
                                Los contactos se mostrarán aquí.
                            </p>

                        </div>

                        <!-- Paginación -->

                        <nav class="pagination-container"
                             aria-label="Paginación de contactos">

                            <button type="button"
                                    id="previous-page"
                                    class="btn btn-outline-secondary btn-sm"
                                    disabled>

                                <i class="bi bi-chevron-left"
                                   aria-hidden="true"></i>

                                Anterior

                            </button>

                            <span id="page-info"
                                  class="page-info">

                                Página 1 de 1

                            </span>

                            <button type="button"
                                    id="next-page"
                                    class="btn btn-outline-secondary btn-sm"
                                    disabled>

                                Siguiente

                                <i class="bi bi-chevron-right"
                                   aria-hidden="true"></i>

                            </button>

                        </nav>

                    </div>

                </div>

            </section>

        </div>

    </main>

    <?php if ($contactManagementEnabled): ?>
        <div class="modal fade"
             id="edit-contact-modal"
             tabindex="-1"
             aria-labelledby="edit-contact-title"
             aria-hidden="true"
             data-bs-backdrop="static">
            <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                <form class="modal-content panel-card" id="edit-contact-form" novalidate>
                    <div class="modal-header">
                        <h2 class="modal-title fs-5" id="edit-contact-title">Editar contacto</h2>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
                    </div>
                    <div class="modal-body">
                        <div class="contact-modal-message" role="status" aria-live="polite"></div>
                        <button type="button" class="btn btn-outline-secondary btn-sm contact-verify-button mb-3" hidden>
                            Verificar estado
                        </button>

                        <div class="mb-3">
                            <label for="edit-name" class="form-label">Nombre <span class="required-mark">*</span></label>
                            <input type="text" class="form-control" id="edit-name" name="name"
                                   maxlength="150" autocomplete="name" aria-describedby="edit-name-error" required>
                            <div id="edit-name-error" class="invalid-feedback"></div>
                        </div>
                        <div class="mb-3">
                            <label for="edit-email" class="form-label">Correo electrónico <span class="required-mark">*</span></label>
                            <input type="text" class="form-control" id="edit-email" name="email"
                                   maxlength="254" autocomplete="email" inputmode="email"
                                   role="combobox" aria-autocomplete="list" aria-expanded="false"
                                   aria-controls="edit-email-domain-suggestions" aria-describedby="edit-email-error" required>
                            <div id="edit-email-error" class="invalid-feedback"></div>
                            <ul id="edit-email-domain-suggestions" class="email-domain-suggestions"
                                role="listbox" aria-label="Dominios de correo sugeridos" hidden></ul>
                        </div>
                        <div>
                            <label for="edit-phone" class="form-label">Teléfono <span class="optional-label">(opcional)</span></label>
                            <input type="tel" class="form-control" id="edit-phone" name="phone"
                                   maxlength="9" inputmode="numeric" autocomplete="tel-national"
                                   aria-describedby="edit-phone-help edit-phone-error">
                            <div id="edit-phone-error" class="invalid-feedback"></div>
                            <div class="form-text" id="edit-phone-help">Nueve dígitos, comenzando por 09.</div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="submit" class="btn btn-primary" id="save-contact-button" disabled>Guardar cambios</button>
                    </div>
                </form>
            </div>
        </div>

        <div class="modal fade"
             id="delete-contact-modal"
             tabindex="-1"
             aria-labelledby="delete-contact-title"
             aria-describedby="delete-contact-description"
             aria-hidden="true"
             data-bs-backdrop="static">
            <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
                <div class="modal-content panel-card">
                    <div class="modal-header">
                        <h2 class="modal-title fs-5" id="delete-contact-title">Eliminar contacto</h2>
                        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>
                    </div>
                    <div class="modal-body">
                        <div class="contact-modal-message" role="status" aria-live="polite"></div>
                        <p id="delete-contact-description" class="contact-delete-description">
                            ¿Querés eliminar definitivamente a <strong id="delete-contact-name"></strong>?
                            Esta acción es permanente.
                        </p>
                        <button type="button" class="btn btn-outline-secondary btn-sm contact-verify-button" hidden>
                            Verificar estado
                        </button>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="button" class="btn btn-danger" id="delete-contact-button">Eliminar contacto</button>
                    </div>
                </div>
            </div>
        </div>
    <?php endif; ?>

    <!-- Pie de página -->

    <footer class="app-footer">

        <div class="container">

            <div class="footer-content">

                <span>
                    RedEMC Contact Manager
                </span>

                <span>
                    Aplicación de demostración
                </span>

            </div>

        </div>

    </footer>

    <!-- jQuery -->

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>

    <?php if ($contactManagementEnabled): ?>
        <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"
                integrity="sha384-YvpcrYf0tY3lHB60NNkmXc5s9fDVZLESaAA55NDzOxhy9GkcIdslK1eN7N6jIeHz"
                crossorigin="anonymous"></script>
    <?php endif; ?>

    <!-- Lógica de contactos -->

    <script src="/assets/js/contacts.js?v=7"></script>
    <script src="/assets/js/email-domain-suggestions.js?v=2"></script>

</body>

</html>
