/*
 * Abrí una copia local con CONTACT_MANAGEMENT_ENABLED=true y esperá que cargue.
 * Evaluá este archivo en la consola del navegador y recargá al terminar.
 * Usa respuestas en memoria y mide los cinco segundos con el reloj real.
 */
(async function testSuccessNotifications() {
    'use strict';

    const $ = window.jQuery;
    const createForm = document.querySelector('#contact-form');
    const editModal = document.querySelector('#edit-contact-modal');
    const deleteModal = document.querySelector('#delete-contact-modal');
    const formMessage = document.querySelector('#form-message');
    const managementMessage = document.querySelector('#management-message');
    const listMessage = document.querySelector('#list-message');
    const search = document.querySelector('#contact-search');
    if (!$ || !editModal || !deleteModal || !window.bootstrap?.Modal) {
        throw new Error('La gestión local de contactos debe estar habilitada.');
    }

    const messages = {
        POST: 'Contacto registrado correctamente.',
        PUT: 'Contacto actualizado correctamente.',
        DELETE: 'Contacto eliminado correctamente.'
    };
    const passed = [];
    const originalAjax = $.ajax;
    const contacts = new Map();
    let nextId = 42001;
    let failList = false;
    let writeFailure;

    function check(condition, description) {
        if (!condition) throw new Error(description);
        passed.push(description);
    }

    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, Math.max(0, ms)));
    }

    async function waitFor(predicate, description, timeout = 2500) {
        const deadline = performance.now() + timeout;
        while (!predicate() && performance.now() < deadline) {
            await sleep(20);
        }
        if (!predicate()) throw new Error(description);
    }

    function input(element, value) {
        element.value = value;
        element.dispatchEvent(new Event('input', {bubbles: true}));
    }

    function contact(data) {
        return {
            id: nextId++,
            createdAt: '2026-01-01T12:00:00Z',
            ...data
        };
    }

    function actionButton(action, id) {
        return document.querySelector('[data-contact-action="' + action + '"][data-contact-id="' + id + '"]');
    }

    async function open(modal, action, id) {
        await waitFor(() => actionButton(action, id), 'No apareció la acción ' + action);
        actionButton(action, id).click();
        await waitFor(() => modal.classList.contains('show') && modal.contains(document.activeElement), 'No se abrió el modal');
    }

    function submitCreate(name, email) {
        input(createForm.elements.namedItem('name'), name);
        input(createForm.elements.namedItem('email'), email);
        createForm.querySelector('[type="submit"]').click();
    }

    function success(region, method) {
        return region.querySelector('.alert-success')?.textContent === messages[method];
    }

    async function untilSuccess(region, method) {
        await waitFor(() => success(region, method), 'Falta la confirmación ' + method);
        return performance.now();
    }

    async function at(started, milliseconds) {
        await sleep(started + milliseconds - performance.now());
    }

    const ana = contact({name: 'Ana Prueba', email: 'ana@example.test', phone: null});
    const bruno = contact({name: 'Bruno Prueba', email: 'bruno@example.test', phone: null});
    contacts.set(ana.id, ana);
    contacts.set(bruno.id, bruno);

    $.ajax = function (options) {
        const url = new URL(options.url, location.href);
        if (url.pathname !== '/api/contacts/') return originalAjax.apply(this, arguments);

        const deferred = $.Deferred();
        setTimeout(function () {
            if (deferred.state() !== 'pending') return;

            const method = options.method;
            const id = Number(url.searchParams.get('id'));
            if (method === 'GET') {
                if (failList && id === 0) {
                    failList = false;
                    deferred.reject({status: 503}, 'error');
                    return;
                }
                const data = id === 0
                    ? {contacts: [...contacts.values()], page: 1, pageSize: 8, total: contacts.size, totalPages: 1}
                    : contacts.get(id);
                deferred.resolve({success: true, data});
                return;
            }

            if (writeFailure) {
                deferred.reject(writeFailure, 'error');
                writeFailure = null;
                return;
            }

            let data;
            if (method === 'POST') {
                data = contact(JSON.parse(options.data));
                contacts.set(data.id, data);
            } else if (method === 'PUT') {
                data = {...contacts.get(id), ...JSON.parse(options.data)};
                contacts.set(id, data);
            } else if (method === 'DELETE') {
                contacts.delete(id);
                data = {id};
            } else {
                throw new Error('Método inesperado durante la prueba: ' + method);
            }
            deferred.resolve({success: true, data, message: messages[method]});
        }, 0);

        return deferred.promise({abort: () => deferred.reject({status: 0}, 'abort')});
    };

    try {
        check([formMessage, managementMessage, listMessage].every(region =>
            region.getAttribute('role') === 'status' && region.getAttribute('aria-live') === 'polite'
        ), 'Las regiones de estado conservan sus atributos de accesibilidad');

        input(search, 'contactos ficticios');
        await waitFor(() => actionButton('edit', ana.id), 'Faltan los contactos ficticios');

        failList = true;
        submitCreate('Julia Prueba', 'julia@example.test');
        const createStarted = await untilSuccess(formMessage, 'POST');
        check(success(formMessage, 'POST'), 'El alta muestra su mensaje de éxito al confirmarse');
        await waitFor(() => listMessage.querySelector('.alert-warning'), 'Falta el aviso de sincronización');
        await at(createStarted, 4500);
        check(success(formMessage, 'POST'), 'El éxito del alta sigue visible antes de cinco segundos');

        const expandedHeight = formMessage.getBoundingClientRect().height;
        let intermediateHeight = false;
        const deadline = createStarted + 6300;
        while (success(formMessage, 'POST') && performance.now() < deadline) {
            const height = formMessage.getBoundingClientRect().height;
            intermediateHeight ||= height > 0 && height < expandedHeight - 0.5;
            await sleep(16);
        }
        check(!success(formMessage, 'POST') && performance.now() - createStarted >= 4900,
            'El éxito del alta desaparece después de cinco segundos');
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            check(intermediateHeight, 'El contenedor reduce su altura durante la salida');
        }
        check(Boolean(listMessage.querySelector('.alert-warning button')),
            'El aviso de sincronización y su reintento siguen disponibles');

        submitCreate('Eva Prueba', 'eva@example.test');
        const secondCreateStarted = await untilSuccess(formMessage, 'POST');
        await open(editModal, 'edit', ana.id);
        input(editModal.querySelector('#edit-name'), 'Ana Editada');
        editModal.querySelector('#save-contact-button').click();
        const editStarted = await untilSuccess(managementMessage, 'PUT');
        check(success(managementMessage, 'PUT'), 'La edición muestra su mensaje de éxito al confirmarse');
        await waitFor(() => !success(formMessage, 'POST'), 'El alta anterior continúa visible después de la edición');
        check(performance.now() - secondCreateStarted < 5000, 'Un éxito nuevo retira el anterior aunque aparezca en otra región');

        await at(editStarted, 1200);
        await open(deleteModal, 'delete', bruno.id);
        deleteModal.querySelector('#delete-contact-button').click();
        const deleteStarted = await untilSuccess(managementMessage, 'DELETE');
        check(success(managementMessage, 'DELETE') && !success(managementMessage, 'PUT'),
            'El éxito de eliminación reemplaza al de edición en la misma región');

        submitCreate('', 'error@example.test');
        await waitFor(() => formMessage.querySelector('.alert-danger'), 'Falta el mensaje de validación');
        await at(editStarted, 5350);
        check(success(managementMessage, 'DELETE') && deleteStarted - editStarted >= 1000,
            'El temporizador anterior no retira el nuevo éxito');
        await at(deleteStarted, 4500);
        check(success(managementMessage, 'DELETE'), 'La eliminación usa su propio período de cinco segundos');
        await waitFor(() => !success(managementMessage, 'DELETE'), 'El éxito de eliminación no desapareció');
        check(Boolean(formMessage.querySelector('.alert-danger')), 'El aviso de validación sigue visible');

        await open(editModal, 'edit', ana.id);
        input(editModal.querySelector('#edit-name'), 'Ana Actualizada');
        editModal.querySelector('#save-contact-button').click();
        const lastEditStarted = await untilSuccess(managementMessage, 'PUT');
        await at(lastEditStarted, 4500);
        check(success(managementMessage, 'PUT'), 'El éxito de edición sigue visible antes de cinco segundos');
        await waitFor(() => !success(managementMessage, 'PUT'), 'El éxito de edición no desapareció');
        check(performance.now() - lastEditStarted >= 4900, 'El éxito de edición desaparece después de cinco segundos');

        writeFailure = {status: 409, responseJSON: {message: 'Error de prueba al registrar el contacto.'}};
        submitCreate('Eva Prueba', 'eva@example.test');
        await waitFor(() => formMessage.textContent.includes('Error de prueba'), 'Falta el error de la API');
        await open(editModal, 'edit', ana.id);
        writeFailure = {status: 503};
        input(editModal.querySelector('#edit-name'), 'Ana En Espera');
        editModal.querySelector('#save-contact-button').click();
        await waitFor(() => editModal.querySelector('.alert-warning'), 'Falta la advertencia de edición');
        await sleep(5200);
        check(Boolean(formMessage.querySelector('.alert-danger')), 'El error de la API permanece después de cinco segundos');
        check(Boolean(editModal.querySelector('.alert-warning')), 'La advertencia de edición permanece después de cinco segundos');
        editModal.querySelector('[data-bs-dismiss="modal"]').click();

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
