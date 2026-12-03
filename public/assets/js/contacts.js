'use strict';

$(function () {

    const API_URL = '/api/contacts/';
    const SEARCH_DELAY = 350;
    const PAGE_SIZE = 8;

    let currentPage = 1;
    let totalPages = 1;
    let isLoading = false;
    let isSaving = false;
    let currentSearch = '';
    let searchTimer = null;
    let activeRequest = null;
    let displayedList = null;
    let listSynced = false;

    // Cargar contactos desde la API

    function loadContacts(page = 1) {
        const previousRequest = activeRequest;
        activeRequest = null;

        if (previousRequest) {
            previousRequest.abort();
        }

        isLoading = true;
        listSynced = false;

        $('#list-message').empty().text('Cargando contactos...');

        updatePaginationButtons();

        const request = $.ajax({
            url: API_URL,
            method: 'GET',
            dataType: 'json',
            data: {
                page: page,
                search: currentSearch
            },
            cache: false,
            timeout: 10000
        });

        activeRequest = request;

        request.done(function (response) {
            if (activeRequest !== request) {
                return;
            }

            const data = response.data;

            currentPage = data.page;
            totalPages = data.totalPages;

            displayedList = {
                contacts: data.contacts,
                page: data.page,
                search: currentSearch
            };

            renderContacts(data.contacts);
            updatePagination(data.total);

            listSynced = true;

            $('#list-message').empty();

        })
        .fail(function (xhr, status) {
            if (status === 'abort' || activeRequest !== request) {
                return;
            }

            listSynced = false;

            $('#contact-count').text('Pendiente de actualizar');
            $('#page-info').text('Listado sin sincronizar');

            const $message = $('<div>')
                .addClass('alert alert-warning')
                .text(
                    'No se pudo actualizar el listado. ' +
                    'Los datos visibles pueden estar desactualizados.'
                );

            const $retry = $('<button>')
                .attr('type', 'button')
                .addClass('btn btn-outline-secondary btn-sm mt-2 d-block')
                .text('Reintentar')
                .on('click', function () {
                    loadContacts(page);
                });

            $('#list-message')
                .empty()
                .append($message.append($retry));

        })
        .always(function () {
            if (activeRequest !== request) {
                return;
            }

            activeRequest = null;
            isLoading = false;

            updatePaginationButtons();
        });
    }

    // Mostrar un alta confirmada sin depender de otra solicitud

    function showCreatedContact(contact) {
        const previousContacts =
            displayedList?.page === 1 &&
            displayedList?.search === ''
                ? displayedList.contacts
                : [];

        const contacts = [
            contact,
            ...previousContacts.filter(
                item => item.id !== contact.id
            )
        ].slice(0, PAGE_SIZE);

        displayedList = {
            contacts: contacts,
            page: 1,
            search: ''
        };

        currentPage = 1;
        listSynced = false;

        renderContacts(contacts);

        $('#contact-count').text('Pendiente de actualizar');
        $('#page-info').text('Página 1 · Sincronizando');
    }

    // Renderizar el listado de contactos

    function renderContacts(contacts) {
        const $list = $('#contacts-list');

        $list.empty();

        if (contacts.length === 0) {
            $list.append(
                $('<div>')
                    .addClass('empty-state')
                    .text(
                        currentSearch !== ''
                            ? 'No se encontraron contactos para esta búsqueda.'
                            : 'Todavía no hay contactos registrados.'
                    )
            );

            return;
        }

        contacts.forEach(function (contact) {
            const initials = contact.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map(word => word.charAt(0))
                .join('')
                .toUpperCase();

            const $item = $('<div>')
                .addClass('contact-item');

            const $avatar = $('<div>')
                .addClass('contact-avatar')
                .attr('aria-hidden', 'true')
                .text(initials);

            const $details = $('<div>')
                .addClass('contact-details');

            const $name = $('<div>')
                .addClass('contact-name')
                .text(contact.name);

            const $email = $('<div>')
                .addClass('small text-secondary')
                .text(contact.email);

            const $phone = $('<div>')
                .addClass('small text-secondary')
                .text(contact.phone ?? 'Sin teléfono');

            const $date = $('<div>')
                .addClass('contact-date mt-1')
                .text('Registrado: ' + formatDate(contact.createdAt));

            $details.append($name, $email, $phone, $date);

            $item.append($avatar, $details);

            $list.append($item);
        });
    }

    // Formatear fecha y hora para Uruguay

    function formatDate(value) {
        return new Intl.DateTimeFormat('es-UY', {
            dateStyle: 'short',
            timeStyle: 'short',
            timeZone: 'America/Montevideo'
        }).format(new Date(value));
    }

    // Actualizar información de paginación

    function updatePagination(total) {
        $('#contact-count').text(
            total + (total === 1 ? ' contacto' : ' contactos')
        );

        $('#page-info').text(
            `Página ${currentPage} de ${totalPages}`
        );
    }

    // Actualizar estado de los botones

    function updatePaginationButtons() {
        $('#previous-page').prop(
            'disabled',
            !listSynced || isLoading || isSaving || currentPage <= 1
        );

        $('#next-page').prop(
            'disabled',
            !listSynced || isLoading || isSaving || currentPage >= totalPages
        );

        $('#submit-button').prop('disabled', isSaving);
    }

    // Registrar un nuevo contacto

    function createContact() {
        if (isSaving) {
            return;
        }

        const contact = {
            name: $('#name').val(),
            email: $('#email').val(),
            phone: $('#phone').val()
        };

        isSaving = true;

        $('#submit-button').text('Registrando...');

        $('#contact-form .form-control')
            .prop('readonly', true);

        updatePaginationButtons();

        $.ajax({
            url: API_URL,
            method: 'POST',
            contentType: 'application/json',
            dataType: 'json',
            data: JSON.stringify(contact),
            timeout: 15000
        })
        .done(function (response) {
            $('#contact-form')[0].reset();

            showFormMessage(response.message, 'success');

            clearTimeout(searchTimer);

            searchTimer = null;
            currentSearch = '';

            $('#contact-search').val('');

            showCreatedContact(response.data);

            loadContacts(1);

        })
        .fail(function (xhr, status) {
            const response = xhr.responseJSON;

            if (
                status === 'timeout' ||
                status === 'parsererror' ||
                xhr.status === 0 ||
                xhr.status >= 500
            ) {
                showFormMessage(
                    'No se pudo confirmar el registro. ' +
                    'Consultá el listado antes de volver a intentarlo.',
                    'warning'
                );

                return;
            }

            if (response && response.errors) {
                showFieldErrors(response.errors);
            }

            showFormMessage(
                response?.message ?? 'No se pudo registrar el contacto.',
                'danger'
            );

        })
        .always(function () {
            isSaving = false;

            $('#submit-button').text('Registrar contacto');

            $('#contact-form .form-control')
                .prop('readonly', false);

            updatePaginationButtons();
        });
    }

    // Limpiar errores anteriores

    function clearErrors() {
        $('#contact-form .form-control')
            .removeClass('is-invalid')
            .removeAttr('aria-invalid');

        $('#contact-form .invalid-feedback').empty();

        $('#form-message').empty();
    }

    // Mostrar errores específicos de cada campo

    function showFieldErrors(errors) {
        const fields = ['name', 'email', 'phone'];

        fields.forEach(function (field) {
            if (errors[field]) {
                $('#' + field)
                    .addClass('is-invalid')
                    .attr('aria-invalid', 'true');

                $('#' + field + '-error')
                    .text(errors[field]);
            }
        });

        $('#contact-form .is-invalid')
            .first()
            .trigger('focus');
    }

    // Mostrar mensaje general del formulario

    function showFormMessage(message, type) {
        $('#form-message').empty().append(
            $('<div>')
                .addClass('alert alert-' + type)
                .text(message)
        );
    }

    // Evento de página anterior

    $('#previous-page').on('click', function () {
        if (
            listSynced &&
            !isLoading &&
            !isSaving &&
            currentPage > 1
        ) {
            loadContacts(currentPage - 1);
        }
    });

    // Evento de página siguiente

    $('#next-page').on('click', function () {
        if (
            listSynced &&
            !isLoading &&
            !isSaving &&
            currentPage < totalPages
        ) {
            loadContacts(currentPage + 1);
        }
    });

    // Validaciones del lado del cliente

    function validateField(field) {
        const value = $('#' + field).val();

        switch (field) {

            case 'name':

                if (value.trim() === '') {
                    return 'El nombre es obligatorio.';
                }

                if (!/^[\p{L} ]+$/u.test(value)) {
                    return 'El nombre solo puede contener letras y espacios.';
                }

                break;

            case 'email':

                if (value.trim() === '') {
                    return 'El correo electrónico es obligatorio.';
                }

                if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/.test(value)) {
                    return 'Ingresá un correo electrónico válido.';
                }

                break;

            case 'phone':

                if (value !== '' && !/^09[0-9]{7}$/.test(value)) {
                    return 'El teléfono debe contener nueve dígitos y comenzar por 09.';
                }

                break;
        }

        return null;
    }

    // Actualizar el estado visual de un campo

    function updateFieldValidation(field, error) {
        const $input = $('#' + field);

        $input.toggleClass('is-invalid', error !== null);

        if (error !== null) {
            $input.attr('aria-invalid', 'true');
        } else {
            $input.removeAttr('aria-invalid');
        }

        $('#' + field + '-error').text(error ?? '');
    }

    // Validaciones en tiempo real

    $('#name, #email, #phone').on('input blur', function (event) {
        if (isSaving) {
            return;
        }

        const field = this.id;
        const $input = $(this);

        // Conservar errores del servidor hasta modificar el campo

        if (
            event.type === 'blur' &&
            $input.hasClass('is-invalid')
        ) {
            return;
        }

        // Evitar errores prematuros al escribir el correo

        if (
            field === 'email' &&
            event.type === 'input' &&
            !$input.hasClass('is-invalid')
        ) {
            return;
        }

        const error = validateField(field);

        updateFieldValidation(field, error);
    });

    // Validar todos los campos antes del registro

    function validateForm() {
        const fields = ['name', 'email', 'phone'];

        let isValid = true;

        fields.forEach(function (field) {
            const error = validateField(field);

            updateFieldValidation(field, error);

            if (error !== null) {
                isValid = false;
            }
        });

        return isValid;
    }

    // Evento de envío del formulario

    $('#contact-form').on('submit', function (event) {
        event.preventDefault();

        if (isSaving) {
            return;
        }

        clearErrors();

        if (!validateForm()) {
            showFormMessage(
                'Revisá los campos indicados.',
                'danger'
            );

            $('#contact-form .is-invalid')
                .first()
                .trigger('focus');

            return;
        }

        createContact();
    });

    // Buscador con debounce y cancelación de solicitudes

    $('#contact-search').on('input', function () {
        clearTimeout(searchTimer);

        currentSearch = $(this).val().trim();

        const previousRequest = activeRequest;

        activeRequest = null;

        if (previousRequest) {
            previousRequest.abort();
        }

        isLoading = true;
        listSynced = false;

        updatePaginationButtons();

        $('#list-message').text('Buscando contactos...');

        searchTimer = setTimeout(function () {
            searchTimer = null;

            loadContacts(1);

        }, SEARCH_DELAY);
    });

    // Carga inicial

    loadContacts();

});