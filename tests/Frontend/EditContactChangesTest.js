/*
 * Abrí una copia local con CONTACT_MANAGEMENT_ENABLED=true y esperá que cargue.
 * Evaluá este archivo en la consola del navegador. Devuelve las comprobaciones
 * exitosas y lanza un error si alguna falla. Durante la prueba, la API de
 * contactos se sustituye por respuestas en memoria. Recargá al terminar.
 */
(async function testEditContactChanges() {
    'use strict';

    const $ = window.jQuery;
    const modal = document.querySelector('#edit-contact-modal');
    if (!$ || !modal || !window.bootstrap?.Modal) {
        throw new Error('La gestión local de contactos debe estar habilitada.');
    }

    const form = modal.querySelector('form');
    const save = modal.querySelector('#save-contact-button');
    const verify = modal.querySelector('.contact-verify-button');
    const search = document.querySelector('#contact-search');
    const alice = {
        id: 41001,
        name: 'Ana Prueba',
        email: 'ana@example.test',
        phone: null,
        createdAt: '2026-01-01T12:00:00Z'
    };
    const bruno = {
        ...alice,
        id: 41002,
        name: 'Bruno Prueba',
        email: 'bruno@example.test',
        phone: '099123456'
    };
    const contacts = new Map([[alice.id, alice], [bruno.id, bruno]]);
    const passed = [];
    const originalAjax = $.ajax;
    let writes = 0;
    let pendingWrite;

    function check(condition, description) {
        if (!condition) {
            throw new Error(description);
        }
        passed.push(description);
    }

    function field(name) {
        return form.elements.namedItem(name);
    }

    function input(element, value) {
        element.value = value;
        element.dispatchEvent(new Event('input', {bubbles: true}));
    }

    function transition(event, action) {
        return new Promise(function (resolve, reject) {
            const onTransition = function () {
                clearTimeout(timeout);
                resolve();
            };
            const timeout = setTimeout(function () {
                $(modal).off(event, onTransition);
                reject(new Error('El modal no completó ' + event));
            }, 3000);
            $(modal).one(event, onTransition);
            action();
        });
    }

    function editButton(id) {
        return document.querySelector('[data-contact-action="edit"][data-contact-id="' + id + '"]');
    }

    function open(id) {
        return transition('shown.bs.modal', () => editButton(id).click());
    }

    function close() {
        return transition('hidden.bs.modal', () => modal.querySelector('[data-bs-dismiss="modal"]').click());
    }

    $.ajax = function (options) {
        const url = new URL(options.url, location.href);
        if (url.pathname !== '/api/contacts/') {
            return originalAjax.apply(this, arguments);
        }

        const deferred = $.Deferred();
        if (options.method === 'PUT') {
            writes++;
            pendingWrite = deferred;
        } else if (options.method === 'GET') {
            const id = url.searchParams.get('id');
            const data = id === null
                ? {contacts: [...contacts.values()], page: 1, pageSize: 8, total: contacts.size, totalPages: 1}
                : contacts.get(Number(id));
            setTimeout(() => deferred.resolve({success: true, data}), 0);
        } else {
            throw new Error('Método inesperado durante la prueba: ' + options.method);
        }

        return deferred.promise({abort: () => deferred.reject({status: 0}, 'abort')});
    };

    try {
        input(search, 'contactos ficticios de la prueba de edición');
        const deadline = Date.now() + 3000;
        while ((!editButton(alice.id) || !editButton(bruno.id)) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 30));
        }
        if (!editButton(alice.id) || !editButton(bruno.id)) {
            throw new Error('El listado no mostró los contactos ficticios.');
        }

        await open(alice.id);
        check(save.disabled && !field('name').readOnly && field('phone').value === '',
            'Al abrir, Guardar está deshabilitado y los campos se pueden editar');

        form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
        check(writes === 0, 'El envío por formulario sin cambios no envía un PUT');

        input(field('name'), '  Ana Prueba  ');
        input(field('email'), 'ANA@EXAMPLE.TEST');
        check(save.disabled, 'Espacios exteriores en nombre, mayúsculas en correo y teléfono vacío conservan los valores');

        input(field('name'), 'Ana  Prueba');
        check(!save.disabled, 'Los espacios internos del nombre sí cuentan como cambio');
        input(field('email'), 'otra@example.test');
        input(field('name'), alice.name);
        check(!save.disabled, 'Revertir un campo mantiene Guardar activo si otro cambió');
        input(field('email'), alice.email);
        check(save.disabled, 'Revertir todos los campos vuelve a deshabilitar Guardar');

        input(field('phone'), '099123456');
        check(!save.disabled, 'Completar un teléfono que estaba vacío habilita Guardar');
        input(field('phone'), '');
        check(save.disabled, 'Restaurar un teléfono vacío vuelve a deshabilitar Guardar');

        input(field('name'), 'Ana 7');
        save.click();
        check(!save.disabled && writes === 0 && field('name').getAttribute('aria-invalid') === 'true' &&
            document.querySelector('#edit-name-error').textContent.trim() !== '',
            'Una diferencia inválida conserva el mensaje de validación y no envía un PUT');

        input(field('name'), 'Ana Editada');
        save.click();
        check(writes === 1 && save.disabled && field('name').readOnly && save.textContent.trim() === 'Guardando...',
            'La escritura en curso bloquea Guardar y los campos');
        pendingWrite.reject({status: 503}, 'error');
        check(save.disabled && !verify.hidden && field('name').value === 'Ana Editada',
            'Un resultado incierto conserva el borrador y bloquea Guardar durante la verificación');

        contacts.set(alice.id, {...alice, name: 'Ana Editada'});
        await transition('hidden.bs.modal', () => verify.click());
        check(writes === 1, 'Verificar un borrador ya persistido cierra el modal sin otro PUT');

        await open(alice.id);
        check(save.disabled && field('name').value === 'Ana Editada',
            'Al reabrir se toman como originales los datos confirmados');
        await close();

        await open(bruno.id);
        input(field('phone'), '');
        check(!save.disabled, 'Quitar un teléfono existente es un cambio efectivo');
        input(field('phone'), bruno.phone);
        check(save.disabled && field('name').value === bruno.name,
            'Otra fila usa su propia referencia y restaurar su teléfono deshabilita Guardar');
        await close();

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
