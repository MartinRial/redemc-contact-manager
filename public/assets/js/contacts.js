'use strict';

$(function () {

    const API_URL = '/api/contacts/';
    const SEARCH_DELAY = 350;
    const PAGE_SIZE = 8;
    const EMAIL_DOMAIN_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
    const EMAIL_ATOM = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+";
    const EMAIL_QUOTED = String.raw`"(?:[\x21\x23-\x5b\x5d-\x7e]|\\[\x21-\x7e])*"`;
    const EMAIL_SEGMENT = `(?:${EMAIL_ATOM}|${EMAIL_QUOTED})`;
    const EMAIL_LOCAL_PATTERN = new RegExp(`^${EMAIL_SEGMENT}(?:\\.${EMAIL_SEGMENT})*$`, 'i');
    const SUCCESS_MESSAGE_DURATION = 5000;
    const MESSAGE_TRANSITION_DURATION = 220;
    const CONTACT_FIELDS = ['name', 'email', 'phone'];
    const $createForm = $('#contact-form');
    const $createMessage = $('#form-message');
    const $clearFormButton = $('#clear-contact-form');
    const $editForm = $('#edit-contact-form');
    const $managementModals = $('#edit-contact-modal, #delete-contact-modal');
    const canManageContacts = $managementModals.length > 0 &&
        typeof window.bootstrap?.Modal === 'function';

    let currentPage = 1;
    let totalPages = 1;
    let isLoading = false;
    let isSaving = false;
    let currentSearch = '';
    let searchTimer = null;
    let activeRequest = null;
    let requestedPage = 1;
    let displayedList = null;
    let listSynced = false;
    let managementDialog = null;
    let successNotification = null;

    function isContactId(id) {
        return Number.isInteger(id) && id > 0 && id <= 4294967295;
    }

    function isContact(data) {
        return isContactId(data?.id) &&
            typeof data.name === 'string' && typeof data.email === 'string' &&
            (data.phone === null || typeof data.phone === 'string') &&
            typeof data.createdAt === 'string' && Number.isFinite(Date.parse(data.createdAt));
    }

    function isContactPage(data) {
        return Array.isArray(data?.contacts) && data.contacts.length <= PAGE_SIZE &&
            data.contacts.every(isContact) && data.pageSize === PAGE_SIZE &&
            Number.isSafeInteger(data.total) && data.total >= 0 &&
            data.totalPages === Math.max(1, Math.ceil(data.total / PAGE_SIZE)) &&
            Number.isSafeInteger(data.page) && data.page >= 1 && data.page <= data.totalPages;
    }

    function hasResponseMessage(response) {
        return typeof response?.message === 'string' && response.message.trim() !== '';
    }

    function hasSuccessData(response, isValidData, requiresMessage = false) {
        return response?.success === true &&
            (!requiresMessage || hasResponseMessage(response)) && isValidData(response.data);
    }

    function keyboardOrigin(event) {
        return event.originalEvent?.detail === 0 && document.activeElement === event.currentTarget
            ? event.currentTarget
            : null;
    }

    // Cargar contactos desde la API

    function loadContacts(page = 1, focusOrigin = null) {
        const previousRequest = activeRequest;
        const search = currentSearch;
        activeRequest = null;

        if (previousRequest) {
            previousRequest.abort();
        }

        isLoading = true;
        listSynced = false;
        requestedPage = page;

        $('#list-message').empty().text('Cargando contactos...');

        updatePaginationButtons();

        const reportFailure = function () {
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
                .on('click', function (event) {
                    loadContacts(search === currentSearch ? page : 1, keyboardOrigin(event));
                });

            $('#list-message')
                .empty()
                .append($message.append($retry));

            if (focusOrigin && (document.activeElement === document.body || document.activeElement === focusOrigin)) {
                $retry.trigger('focus');
            }
        };

        const request = $.ajax({
            url: API_URL,
            method: 'GET',
            dataType: 'json',
            data: {
                page: page,
                search: search
            },
            cache: false,
            timeout: 10000
        });

        activeRequest = request;

        request.done(function (response) {
            if (activeRequest !== request) {
                return;
            }

            if (!hasSuccessData(response, isContactPage)) {
                reportFailure();
                return;
            }

            const data = response.data;

            currentPage = data.page;
            totalPages = data.totalPages;

            displayedList = {
                contacts: data.contacts,
                page: data.page,
                search: search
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

            reportFailure();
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

    function renderContacts(contacts, isProvisional = false) {
        const $list = $('#contacts-list');

        $list.empty();

        if (contacts.length === 0) {
            let message = currentSearch !== ''
                ? 'No se encontraron contactos para esta búsqueda.'
                : 'Todavía no hay contactos registrados.';

            if (isProvisional) {
                message = 'Sin contactos visibles en esta página.';
            }

            $list.append($('<div>').addClass('empty-state').text(message));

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

            if (canManageContacts) {
                $item.addClass('contact-item-managed');

                $item.append(
                    $('<div>').addClass('contact-actions').append(
                        contactActionButton(contact, 'edit', 'Editar', 'bi-pencil'),
                        contactActionButton(contact, 'delete', 'Eliminar', 'bi-trash')
                    )
                );
            }

            $list.append($item);
        });
    }

    function contactActionButton(contact, action, label, icon) {
        return $('<button>')
            .attr({
                type: 'button',
                'aria-label': label + ' a ' + contact.name,
                title: label + ' contacto',
                'data-contact-action': action,
                'data-contact-id': contact.id
            })
            .addClass('btn contact-action btn-outline-' + (action === 'edit' ? 'secondary' : 'danger'))
            .prop('disabled', isSaving)
            .append($('<i>').addClass('bi ' + icon).attr('aria-hidden', 'true'));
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
        $('#contacts-list [data-contact-action]').prop('disabled', isSaving);
        updateClearFormButton();
    }

    function updateClearFormButton() {
        $clearFormButton.prop('disabled', isSaving || !Object.values(readContact($createForm))
            .some(value => value !== ''));
    }

    // Registrar un nuevo contacto

    function createContact() {
        if (isSaving) {
            return;
        }

        const contact = readContact($createForm);

        isSaving = true;

        $('#submit-button').text('Registrando...');

        $createForm.find('.form-control').prop('readonly', true);

        updatePaginationButtons();

        const warnUncertain = function () {
            showMessage(
                $createMessage,
                'No se pudo confirmar el registro. ' +
                'Consultá el listado antes de volver a intentarlo.',
                'warning'
            );
        };

        $.ajax({
            url: API_URL,
            method: 'POST',
            contentType: 'application/json',
            dataType: 'json',
            data: JSON.stringify(contact),
            timeout: 15000
        })
        .done(function (response) {
            if (!hasSuccessData(response, isContact, true)) {
                warnUncertain();
                return;
            }

            $createForm[0].reset();

            showMessage($createMessage, response.message, 'success', { autoDismiss: true });

            clearTimeout(searchTimer);

            searchTimer = null;
            currentSearch = '';

            $('#contact-search').val('');

            showCreatedContact(response.data);

            loadContacts(1);

        })
        .fail(function (xhr, status) {
            const response = xhr.responseJSON;

            if (isUncertainResult(xhr, status)) {
                warnUncertain();
                return;
            }

            if (response && response.errors) {
                showFieldErrors($createForm, response.errors);
            }

            showMessage(
                $createMessage,
                hasResponseMessage(response) ? response.message : 'No se pudo registrar el contacto.',
                'danger'
            );

        })
        .always(function () {
            isSaving = false;

            $('#submit-button').text('Registrar contacto');

            $createForm.find('.form-control').prop('readonly', false);

            updatePaginationButtons();
        });
    }

    function isUncertainResult(xhr, status) {
        return status === 'timeout' || status === 'parsererror' ||
            xhr.status === 0 || xhr.status >= 500;
    }

    function isMissingContact(xhr) {
        return xhr.status === 404 && xhr.responseJSON?.success === false && hasResponseMessage(xhr.responseJSON);
    }

    function contactUrl(id) {
        return API_URL + '?id=' + encodeURIComponent(id);
    }

    function openManagementDialog(trigger) {
        if (isSaving || managementDialog) {
            return;
        }

        const contact = displayedList?.contacts.find(
            item => String(item.id) === trigger.dataset.contactId
        );

        if (!contact) {
            return;
        }

        const editing = trigger.dataset.contactAction === 'edit';
        const $modal = editing ? $('#edit-contact-modal') : $('#delete-contact-modal');
        const dialog = {
            contact: { ...contact },
            trigger: trigger,
            editing: editing,
            modal: window.bootstrap.Modal.getOrCreateInstance($modal[0]),
            $modal: $modal,
            $message: $modal.find('.contact-modal-message'),
            $verify: $modal.find('.contact-verify-button'),
            $confirm: editing ? $('#save-contact-button') : $('#delete-contact-button'),
            ready: false,
            uncertain: null,
            verification: null,
            missing: false
        };

        managementDialog = dialog;
        dialog.$message.empty();

        if (editing) {
            clearErrors($editForm, dialog.$message);

            CONTACT_FIELDS.forEach(function (field) {
                getField($editForm, field).val(contact[field] ?? '');
            });
        } else {
            $('#delete-contact-name').text(contact.name);
        }

        updateManagementButtons(dialog);
        dialog.modal.show(trigger);
    }

    function updateManagementButtons(dialog) {
        const verifying = dialog.verification !== null;
        const uncertain = dialog.uncertain !== null;
        const locked = !dialog.ready || isSaving || verifying || uncertain || dialog.missing;
        const canConfirm = !locked && (
            !dialog.editing || !matchesDraft(dialog.contact, readContact($editForm))
        );

        let label = dialog.editing ? 'Guardar cambios' : 'Eliminar contacto';

        if (isSaving) {
            label = dialog.editing ? 'Guardando...' : 'Eliminando...';
        }

        dialog.$confirm.prop('disabled', !canConfirm).text(label);
        dialog.$modal.find('[data-bs-dismiss="modal"]').prop('disabled', isSaving);
        dialog.$verify
            .prop('hidden', !uncertain)
            .prop('disabled', !dialog.ready || isSaving || verifying)
            .text(verifying ? 'Verificando...' : 'Verificar estado');

        if (dialog.editing) {
            $editForm.find('.form-control').prop('readonly', locked);
        }
    }

    function refreshManagedList(id, contact) {
        let page = 1;

        if (searchTimer === null) {
            if (activeRequest) {
                page = requestedPage;
            } else if (displayedList?.search === currentSearch) {
                page = currentPage;
            }
        }

        clearTimeout(searchTimer);
        searchTimer = null;
        listSynced = false;

        if (displayedList) {
            const contacts = displayedList.contacts;
            displayedList.contacts = contact
                ? contacts.map(item => item.id === id ? contact : item)
                : contacts.filter(item => item.id !== id);

            renderContacts(displayedList.contacts, true);
        }

        $('#contact-count').text('Pendiente de actualizar');
        $('#page-info').text('Sincronizando listado');
        loadContacts(page);
    }

    function saveManagementChange(dialog, values) {
        const options = {
            url: contactUrl(dialog.contact.id),
            method: dialog.editing ? 'PUT' : 'DELETE',
            dataType: 'json',
            timeout: 15000
        };

        if (dialog.editing) {
            options.contentType = 'application/json';
            options.data = JSON.stringify(values);
        }

        let closeDialog = false;
        isSaving = true;
        updatePaginationButtons();
        updateManagementButtons(dialog);

        const warnUncertain = function () {
            dialog.uncertain = values ?? {};
            showMessage(
                dialog.$message,
                'No se pudo confirmar el resultado. Verificá el estado del contacto antes de continuar.',
                'warning'
            );
        };
        const isConfirmedChange = data => data?.id === dialog.contact.id && (!dialog.editing || isContact(data));

        $.ajax(options)
            .done(function (response) {
                if (!hasSuccessData(response, isConfirmedChange, true)) {
                    warnUncertain();
                    return;
                }

                refreshManagedList(dialog.contact.id, dialog.editing ? response.data : null);
                showMessage($('#management-message'), response.message, 'success', { autoDismiss: true });
                closeDialog = true;
            })
            .fail(function (xhr, status) {
                const response = xhr.responseJSON;

                if (isUncertainResult(xhr, status) || (xhr.status === 404 && !isMissingContact(xhr))) {
                    warnUncertain();
                    return;
                }

                if (isMissingContact(xhr)) {
                    dialog.missing = true;
                    refreshManagedList(dialog.contact.id, null);
                }

                if (dialog.editing && response?.errors) {
                    showFieldErrors($editForm, response.errors);
                }

                showMessage(
                    dialog.$message,
                    hasResponseMessage(response) ? response.message : 'No se pudo completar la operación.',
                    'danger'
                );
            })
            .always(function () {
                isSaving = false;
                updatePaginationButtons();
                updateManagementButtons(dialog);

                if (closeDialog) {
                    dialog.modal.hide();
                } else if (dialog.uncertain) {
                    dialog.$verify.trigger('focus');
                }
            });
    }

    function normalizeContactFields(contact) {
        return {
            name: contact.name.replace(/^ +| +$/g, ''),
            email: contact.email.replace(/[A-Z]/g, letter => letter.toLowerCase()),
            phone: contact.phone ?? ''
        };
    }

    function matchesDraft(contact, draft) {
        const saved = normalizeContactFields(contact);
        const edited = normalizeContactFields(draft);

        return CONTACT_FIELDS.every(field => saved[field] === edited[field]);
    }

    function verifyManagementChange(dialog) {
        if (dialog.uncertain === null || dialog.verification || isSaving) {
            return;
        }

        const request = $.ajax({
            url: contactUrl(dialog.contact.id),
            method: 'GET',
            dataType: 'json',
            cache: false,
            timeout: 10000
        });

        let closeDialog = false;
        dialog.verification = request;
        updateManagementButtons(dialog);

        const warnVerificationFailure = function () {
            showMessage(dialog.$message, 'No se pudo verificar el estado del contacto. Volvé a intentarlo.', 'warning');
        };

        request.done(function (response) {
            if (managementDialog !== dialog) {
                return;
            }

            if (!hasSuccessData(response, data => isContact(data) && data.id === dialog.contact.id)) {
                warnVerificationFailure();
                return;
            }

            const contact = response.data;
            closeDialog = dialog.editing && matchesDraft(contact, dialog.uncertain);
            dialog.contact = contact;
            dialog.uncertain = null;
            refreshManagedList(contact.id, contact);

            if (closeDialog) {
                showMessage($('#management-message'), 'Los datos guardados coinciden con tu edición.', 'success');
            } else if (dialog.editing) {
                showMessage(
                    dialog.$message,
                    'Datos guardados actualmente: ' + contact.name + ', ' + contact.email +
                        ', ' + (contact.phone ?? 'sin teléfono') + '. Tu borrador se conserva.',
                    'warning'
                );
            } else {
                $('#delete-contact-name').text(contact.name);
                showMessage(dialog.$message, 'El contacto sigue registrado.', 'warning');
            }
        })
        .fail(function (xhr, status) {
            if (status === 'abort' || managementDialog !== dialog) {
                return;
            }

            if (!isMissingContact(xhr)) {
                warnVerificationFailure();
                return;
            }

            dialog.uncertain = null;
            dialog.missing = true;
            refreshManagedList(dialog.contact.id, null);

            if (dialog.editing) {
                showMessage(dialog.$message, 'El contacto ya no está en el listado. Tu borrador se conserva.', 'warning');
            } else {
                showMessage($('#management-message'), 'El contacto ya no está en el listado.', 'info');
                closeDialog = true;
            }
        })
        .always(function () {
            if (managementDialog !== dialog) {
                return;
            }

            dialog.verification = null;
            updateManagementButtons(dialog);

            if (closeDialog) {
                dialog.modal.hide();
            } else if (dialog.uncertain) {
                dialog.$verify.trigger('focus');
            } else if (dialog.editing) {
                getField($editForm, 'name').trigger('focus');
            } else {
                dialog.$modal.find('.modal-footer [data-bs-dismiss="modal"]').trigger('focus');
            }
        });
    }

    if (canManageContacts) {
        $('#contacts-list').on('click', '[data-contact-action]', function () {
            openManagementDialog(this);
        });

        $managementModals.on('shown.bs.modal', function () {
            const dialog = managementDialog;
            dialog.ready = true;
            updateManagementButtons(dialog);

            if (dialog.editing) {
                getField($editForm, 'name').trigger('focus');
            } else {
                $(this).find('.modal-footer [data-bs-dismiss="modal"]').trigger('focus');
            }
        });

        $managementModals.on('hide.bs.modal', function (event) {
            if (isSaving) {
                event.preventDefault();
                return;
            }

            managementDialog.ready = false;
            updateManagementButtons(managementDialog);
        });

        $managementModals.on('hidden.bs.modal', function () {
            const dialog = managementDialog;
            managementDialog = null;
            dialog.verification?.abort();

            if (dialog.trigger.isConnected) {
                dialog.trigger.focus();
            } else {
                $('#contact-search').trigger('focus');
            }
        });

        $editForm.on('input change', '.form-control', function () {
            if (managementDialog?.editing) {
                updateManagementButtons(managementDialog);
            }
        });

        $editForm.on('submit', function (event) {
            event.preventDefault();

            const dialog = managementDialog;

            if (!dialog?.editing) {
                return;
            }

            updateManagementButtons(dialog);

            if (dialog.$confirm.prop('disabled')) {
                return;
            }

            clearErrors($editForm, dialog.$message);

            if (validateForm($editForm, dialog.$message)) {
                saveManagementChange(dialog, readContact($editForm));
            }
        });

        $('#delete-contact-button').on('click', function () {
            const dialog = managementDialog;

            if (dialog && !dialog.editing && !this.disabled) {
                saveManagementChange(dialog);
            }
        });

        $managementModals.on('click', '.contact-verify-button', function () {
            if (managementDialog) {
                verifyManagementChange(managementDialog);
            }
        });
    }

    function getField($form, field) {
        return $form.find('[name="' + field + '"]');
    }

    function readContact($form) {
        return {
            name: getField($form, 'name').val(),
            email: getField($form, 'email').val(),
            phone: getField($form, 'phone').val()
        };
    }

    function clearErrors($form, $message) {
        $form.find('.form-control')
            .removeClass('is-invalid')
            .removeAttr('aria-invalid');

        $form.find('.invalid-feedback').empty();

        if (successNotification?.target !== $message[0]) {
            $message.empty();
        }
    }

    // Mostrar errores específicos de cada campo

    function showFieldErrors($form, errors) {
        CONTACT_FIELDS.forEach(function (field) {
            if (typeof errors[field] === 'string' && errors[field].trim() !== '') {
                updateFieldValidation(getField($form, field), errors[field]);
            }
        });

        $form.find('.is-invalid').first().trigger('focus');
    }

    function messageTransitionDuration() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 0
            : MESSAGE_TRANSITION_DURATION;
    }

    function dismissSuccessNotification(animate = true) {
        if (!successNotification) {
            return;
        }

        const { $notice, timeout } = successNotification;
        successNotification = null;
        clearTimeout(timeout);
        $notice.stop(true);

        if (!animate) {
            $notice.remove();
            return;
        }

        $notice.animate({ opacity: 'hide', height: 'hide' }, messageTransitionDuration(), function () {
            this.remove();
        });
    }

    function scheduleSuccessDismissal($target, $notice) {
        const notification = { target: $target[0], $notice };
        notification.timeout = setTimeout(function () {
            if (successNotification === notification) {
                dismissSuccessNotification();
            }
        }, SUCCESS_MESSAGE_DURATION);
        successNotification = notification;
    }

    function showMessage($target, message, type, { autoDismiss = false, validationSummary = false } = {}) {
        const $alert = $('<div>')
            .addClass('alert alert-' + type)
            .toggleClass('validation-summary', validationSummary)
            .text(message);
        const replaceSuccess = successNotification?.target === $target[0];
        const timedSuccess = type === 'success' && autoDismiss;

        if (replaceSuccess && timedSuccess) {
            const { $notice, timeout } = successNotification;
            clearTimeout(timeout);
            $notice.empty().append($alert);
            scheduleSuccessDismissal($target, $notice);
            return;
        }

        if (replaceSuccess || type === 'success') {
            dismissSuccessNotification(!replaceSuccess);
        }

        $target.empty();

        if (!timedSuccess) {
            $target.append($alert);
            return;
        }

        const $notice = $('<div>').addClass('overflow-hidden').append($alert).hide().appendTo($target);
        $notice.animate({ opacity: 'show', height: 'show' }, messageTransitionDuration());
        scheduleSuccessDismissal($target, $notice);
    }

    // Evento de página anterior

    $('#previous-page').on('click', function (event) {
        if (
            listSynced &&
            !isLoading &&
            !isSaving &&
            currentPage > 1
        ) {
            loadContacts(currentPage - 1, keyboardOrigin(event));
        }
    });

    // Evento de página siguiente

    $('#next-page').on('click', function (event) {
        if (
            listSynced &&
            !isLoading &&
            !isSaving &&
            currentPage < totalPages
        ) {
            loadContacts(currentPage + 1, keyboardOrigin(event));
        }
    });

    // Validaciones del lado del cliente

    function isValidEmail(value) {
        if (value.length > 254 || /[^\x21-\x7e]/.test(value)) {
            return false;
        }

        const at = value.indexOf('@');
        return at > 0 && at <= 64 && at === value.lastIndexOf('@') &&
            EMAIL_LOCAL_PATTERN.test(value.slice(0, at)) && EMAIL_DOMAIN_PATTERN.test(value.slice(at + 1));
    }

    function validateField(field, value) {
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

                if (!isValidEmail(value)) {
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

    function updateFieldValidation($input, error) {
        $input.toggleClass('is-invalid', error !== null);

        if (error !== null) {
            $input.attr('aria-invalid', 'true');
        } else {
            $input.removeAttr('aria-invalid');
        }

        $('#' + $input.attr('id') + '-error').text(error ?? '');
    }

    // Validaciones en tiempo real

    $createForm.add($editForm).on('input change focusout', '.form-control', function (event) {
        if (isSaving || this.readOnly) {
            return;
        }

        const field = this.name;
        const $input = $(this);
        const $message = this.form === $createForm[0]
            ? $createMessage
            : $editForm.find('.contact-modal-message');
        const $summary = $message.children('.validation-summary');
        const correcting = $summary.length > 0;

        // Conservar errores del servidor hasta modificar el campo

        if (!correcting && (event.type === 'change' ||
            (event.type === 'focusout' && $input.hasClass('is-invalid')))) {
            return;
        }

        // Evitar errores prematuros al escribir el correo

        if (
            field === 'email' &&
            event.type === 'input' &&
            !correcting &&
            !$input.hasClass('is-invalid')
        ) {
            return;
        }

        updateFieldValidation($input, validateField(field, $input.val()));

        if (correcting && !$(this.form).find('.is-invalid').length) {
            $summary.remove();
        }
    });

    function validateForm($form, $message) {
        let isValid = true;

        CONTACT_FIELDS.forEach(function (field) {
            const $input = getField($form, field);
            const error = validateField(field, $input.val());

            updateFieldValidation($input, error);

            if (error !== null) {
                isValid = false;
            }
        });

        if (!isValid) {
            showMessage($message, 'Revisá los campos indicados.', 'danger', { validationSummary: true });
            $form.find('.is-invalid').first().trigger('focus');
        }

        return isValid;
    }

    $createForm.on('input change focusin', '.form-control', updateClearFormButton);

    $clearFormButton.on('click', function () {
        if (isSaving || this.disabled) {
            return;
        }

        $createForm[0].reset();
        getField($createForm, 'name').trigger('focus');
        clearErrors($createForm, $createMessage);
        updateClearFormButton();
    });

    // Evento de envío del formulario

    $createForm.on('submit', function (event) {
        event.preventDefault();

        if (isSaving) {
            return;
        }

        clearErrors($createForm, $createMessage);

        if (validateForm($createForm, $createMessage)) {
            createContact();
        }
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
