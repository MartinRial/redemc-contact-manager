/*
 * Abrí la aplicación local con CONTACT_MANAGEMENT_ENABLED=true y esperá el listado.
 * Evaluá el archivo completo en la consola del navegador. Usa respuestas
 * simuladas y contactos ficticios. Recargá al terminar.
 */
(async function testStabilizationRegression() {
    'use strict';

    const $ = window.jQuery;
    const select = selector => document.querySelector(selector);
    const createForm = select('#contact-form');
    const editModal = select('#edit-contact-modal');
    const deleteModal = select('#delete-contact-modal');
    if (!$ || !createForm || !editModal || !deleteModal || !window.bootstrap?.Modal) {
        throw new Error('La gestión local de contactos debe estar habilitada.');
    }

    const search = select('#contact-search');
    const createName = createForm.elements.namedItem('name');
    const createEmail = createForm.elements.namedItem('email');
    const createSubmit = select('#submit-button');
    const editName = select('#edit-name');
    const save = select('#save-contact-button');
    const remove = select('#delete-contact-button');
    const editVerify = editModal.querySelector('.contact-verify-button');
    const deleteVerify = deleteModal.querySelector('.contact-verify-button');
    const record = {
        id: 41003,
        name: 'Ana Prueba',
        email: 'ana@example.test',
        phone: null,
        createdAt: '2026-01-01T12:00:00Z'
    };
    const success = data => ({success: true, message: 'Confirmación simulada', data});
    const list = contacts => ({
        success: true,
        data: {contacts, page: 1, pageSize: 8, total: contacts.length, totalPages: 1}
    });
    const originalAjax = $.ajax;
    const passed = [];
    const writes = [];
    let listResponse = list([record]);
    let listReads = 0;
    let detailRequest;

    function check(condition, description) {
        if (!condition) {
            throw new Error(description);
        }
        passed.push(description);
    }

    function input(field, value) {
        field.value = value;
        field.dispatchEvent(new Event('input', {bubbles: true}));
    }

    function action(mode) {
        return select(`[data-contact-action="${mode}"][data-contact-id="${record.id}"]`);
    }

    function transition(modal, event, callback) {
        return new Promise((resolve, reject) => {
            function complete() {
                clearTimeout(timeout);
                resolve();
            }
            const timeout = setTimeout(() => {
                $(modal).off(event, complete);
                reject(new Error(`El modal no completó ${event}`));
            }, 3000);
            $(modal).one(event, complete);
            callback();
        });
    }

    async function waitFor(predicate, description) {
        const deadline = Date.now() + 3000;
        while (!predicate()) {
            if (Date.now() >= deadline) {
                throw new Error(description);
            }
            await new Promise(resolve => setTimeout(resolve, 25));
        }
    }

    async function searchWith(response, query) {
        const previous = listReads;
        listResponse = response;
        input(search, query);
        await waitFor(() => listReads > previous, 'No se consultó la lista');
    }

    function submitCreate(email) {
        input(createName, record.name);
        input(createEmail, email);
        createForm.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    }

    $.ajax = function (options) {
        const url = new URL(options.url, location.href);
        if (url.pathname !== '/api/contacts/') {
            return originalAjax.apply(this, arguments);
        }

        const request = $.Deferred();
        const id = url.searchParams.get('id');
        if (options.method !== 'GET') {
            writes.push({request, method: options.method, id, body: options.data});
        } else if (id !== null) {
            detailRequest = {request, id};
        } else {
            listReads++;
            request.resolve(listResponse);
        }
        return request.promise({abort: () => request.reject({status: 0}, 'abort')});
    };

    try {
        await searchWith(list([record]), 'registro ficticio');
        check(Boolean(action('edit')), 'Se muestra la ficha de referencia');

        const malformedLists = [
            [{success: true}, 'sin data'],
            [list([{...record, createdAt: 'fecha-inválida'}]), 'con fecha inválida'],
            [{...list([]), success: false}, 'con success false']
        ];
        for (const [response, label] of malformedLists) {
            await searchWith(response, `respuesta ${label}`);
            check(Boolean(select('#list-message button')) && Boolean(action('edit')),
                `GET ${label} conserva la ficha y ofrece reintento`);
        }
        listResponse = list([record]);
        select('#list-message button').click();
        check(!select('#list-message button') && Boolean(action('edit')), 'El reintento válido recupera la lista');

        submitCreate('ana.nueva@example.test');
        check(writes.at(-1)?.method === 'POST' && createSubmit.disabled, 'El POST en curso bloquea el formulario');
        writes.at(-1).request.resolve({success: false, message: 'Rechazado', data: record});
        check(createEmail.value === 'ana.nueva@example.test' && createName.value === record.name &&
            !createSubmit.disabled && Boolean(select('#form-message .alert-warning')) &&
            !select('#form-message .alert-success') && writes.length === 1,
            'POST con success false conserva el borrador, libera el formulario y no se reenvía');

        await transition(editModal, 'shown.bs.modal', () => action('edit').click());
        input(editName, 'Ana Editada');
        const beforeEdit = select('#management-message').textContent;
        save.click();
        const edited = {...record, name: editName.value};
        check(writes.at(-1)?.method === 'PUT' && save.disabled && editName.readOnly, 'El PUT en curso bloquea la edición');
        writes.at(-1).request.resolve(success({...edited, id: record.id + 1}));
        check(editModal.classList.contains('show') && editName.value === edited.name && !editVerify.hidden &&
            !editVerify.disabled && Boolean(action('edit')) && select('#management-message').textContent === beforeEdit,
            'PUT con otro ID mantiene el modal, el borrador y la opción de verificar');

        editVerify.click();
        check(editVerify.disabled && detailRequest.id === String(record.id), 'Verificar consulta el ID esperado y bloquea la acción');
        detailRequest.request.resolve(success({...edited, id: record.id + 1}));
        check(editModal.classList.contains('show') && !editVerify.hidden && !editVerify.disabled &&
            editName.value === edited.name && writes.length === 2,
            'GET de detalle con otro ID libera Verificar y no confirma ni reenvía el PUT');
        listResponse = list([edited]);
        await transition(editModal, 'hidden.bs.modal', () => {
            editVerify.click();
            detailRequest.request.resolve(success(edited));
        });
        check(writes.length === 2, 'El detalle correcto confirma la edición sin otro PUT');

        const malformedDeletes = [
            [{success: false, message: 'No confirmado', data: {id: record.id}}, 'con success false'],
            [success({id: record.id + 1}), 'con otro ID']
        ];
        for (const [response, label] of malformedDeletes) {
            await transition(deleteModal, 'shown.bs.modal', () => action('delete').click());
            const before = writes.length;
            const beforeDelete = select('#management-message').textContent;
            remove.click();
            writes.at(-1).request.resolve(response);
            check(deleteModal.classList.contains('show') && Boolean(action('delete')) &&
                !deleteVerify.hidden && !deleteVerify.disabled && remove.disabled &&
                select('#management-message').textContent === beforeDelete && writes.length === before + 1,
                `DELETE ${label} conserva la ficha y requiere verificación sin reenvío`);
            await transition(deleteModal, 'hidden.bs.modal', () => deleteModal.querySelector('[data-bs-dismiss="modal"]').click());
        }

        const email254 = `${'l'.repeat(64)}@${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(57)}.com`;
        const invalid = [
            ['analia@demdsd,.com', 'coma en el dominio'],
            ['ana@dominio..com', 'puntos consecutivos en el dominio'],
            ['ana..prueba@dominio.com', 'puntos consecutivos en la parte local'],
            ['ana@-dominio.com', 'guion al inicio de etiqueta'],
            ['ana@dominio-.com', 'guion al final de etiqueta'],
            ['ana@mi dominio.com', 'espacios internos'],
            [`${'a'.repeat(65)}@example.test`, 'parte local de 65 caracteres'],
            [`ana@${'a'.repeat(64)}.com`, 'etiqueta de 64 caracteres'],
            [email254.replace('.com', 'c.com'), 'dirección de 255 caracteres']
        ];
        for (const [email, label] of invalid) {
            const before = writes.length;
            submitCreate(email);
            check(writes.length === before && createEmail.getAttribute('aria-invalid') === 'true',
                `El cliente rechaza ${label} sin HTTP`);
        }

        const valid = [
            ['ana+filtro@sub.example.test', 'signo + y subdominio'],
            [email254, 'dirección de 254 caracteres']
        ];
        for (const [email, label] of valid) {
            const before = writes.length;
            submitCreate(email);
            const write = writes.at(-1);
            check(writes.length === before + 1 && write.method === 'POST' && JSON.parse(write.body).email === email,
                `El cliente permite ${label}`);
            write.request.reject({status: 409, responseJSON: {message: 'Fin de la prueba'}}, 'error');
        }

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
