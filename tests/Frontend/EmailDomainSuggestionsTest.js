/*
 * Abrí la aplicación local con CONTACT_MANAGEMENT_ENABLED=true y esperá el listado.
 * Evaluá este archivo en la consola de Chrome. Durante la prueba, la API de
 * contactos responde con datos ficticios en memoria. Recargá al terminar.
 */
(async function testEmailDomainSuggestions() {
    'use strict';

    const $ = window.jQuery;
    const email = document.querySelector('#email');
    const editEmail = document.querySelector('#edit-email');
    const name = document.querySelector('#name');
    const modal = document.querySelector('#edit-contact-modal');
    const search = document.querySelector('#contact-search');
    const save = document.querySelector('#save-contact-button');
    if (!$ || !email || !editEmail || !modal || !window.bootstrap?.Modal) {
        throw new Error('La aplicación local debe estar cargada y la gestión habilitada.');
    }

    const domains = ['gmail.com', 'hotmail.com', 'outlook.com'];
    const excludedDomains = ['yahoo.com', 'icloud.com', 'adinet.com.uy'];
    const contact = {id: 41001, name: 'Ana Prueba', email: 'ana@gmail.com', phone: null, createdAt: '2026-01-01T12:00:00Z'};
    const passed = [];
    const originalAjax = $.ajax;
    let writes = 0;

    function check(condition, description) {
        if (!condition) {
            throw new Error(description);
        }
        passed.push(description);
    }

    function listbox(field) {
        return document.getElementById(field.getAttribute('aria-controls'));
    }

    function options(field) {
        return [...listbox(field).querySelectorAll('[role="option"]')];
    }

    function open(field) {
        return field.getAttribute('aria-expanded') === 'true' && !listbox(field).hidden;
    }

    function closed(field) {
        return field.getAttribute('aria-expanded') === 'false' && listbox(field).hidden &&
            !field.hasAttribute('aria-activedescendant');
    }

    function activeOption(field) {
        return document.getElementById(field.getAttribute('aria-activedescendant'));
    }

    function input(field, value) {
        field.value = value;
        field.dispatchEvent(new Event('input', {bubbles: true}));
    }

    function key(field, keyName) {
        const event = new KeyboardEvent('keydown', {key: keyName, bubbles: true, cancelable: true});
        field.dispatchEvent(event);
        return event.defaultPrevented;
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

    $.ajax = function (options) {
        if (new URL(options.url, location.href).pathname !== '/api/contacts/') {
            return originalAjax.apply(this, arguments);
        }

        const request = $.Deferred();
        if (options.method === 'GET') {
            const data = {contacts: [contact], page: 1, pageSize: 8, total: 1, totalPages: 1};
            setTimeout(() => request.resolve({success: true, data}), 0);
        } else {
            writes++;
            request.reject({status: 400}, 'error');
        }
        return request.promise({abort: () => request.reject({status: 0}, 'abort')});
    };

    try {
        check([email, editEmail].every(field => field.inputMode === 'email' && field.labels.length > 0 &&
            field.getAttribute('role') === 'combobox' && listbox(field)?.getAttribute('role') === 'listbox' && closed(field)),
            'Registro y edición tienen etiqueta, teclado de correo y controles accesibles');
        check(email.getAttribute('aria-controls') === 'email-domain-suggestions' &&
            editEmail.getAttribute('aria-controls') === 'edit-email-domain-suggestions', 'Cada campo controla su propia lista');

        email.focus();
        input(email, 'ana');
        check(closed(email), 'Sin arroba la lista permanece cerrada');
        input(email, '@');
        check(open(email), 'La primera arroba abre las sugerencias');
        input(email, 'ana@');
        check(open(email) && options(email).map(option => option.textContent.trim()).sort().join() === domains.slice().sort().join(),
            'Una arroba después de la parte local muestra los tres dominios');

        const arrowHandled = key(email, 'ArrowDown');
        const first = activeOption(email);
        key(email, 'ArrowDown');
        const second = activeOption(email);
        key(email, 'ArrowUp');
        check(arrowHandled && first && second && first !== second && activeOption(email) === first &&
            first.getAttribute('aria-selected') === 'true' && document.activeElement === email,
            'Las flechas cambian la opción activa de forma accesible y conservan el foco');
        check(key(email, 'Escape') && closed(email) && email.value === 'ana@',
            'Escape cierra la lista sin modificar el correo');

        input(email, '  Ana+prueba@OUT\t');
        check(email.value === 'Ana+prueba@OUT' && open(email) &&
            options(email).map(option => option.textContent.trim()).join() === 'outlook.com',
            'El prefijo filtra sin distinguir mayúsculas y se conserva el recorte exterior del campo');
        key(email, 'ArrowDown');
        check(key(email, 'Enter') && closed(email) && email.value === 'Ana+prueba@outlook.com' && writes === 0,
            'Enter completa la opción activa, conserva la parte local y no envía el formulario');
        input(email, 'ana@outlook.com');
        check(closed(email), 'Un dominio completo no vuelve a sugerirse');

        input(email, 'ana@HOT');
        options(email)[0]?.click();
        check(closed(email) && email.value === 'ana@hotmail.com', 'Un clic completa el dominio elegido');
        input(email, 'ana@');
        check(!key(email, 'Tab') && closed(email) && email.value === 'ana@', 'Tab permite cambiar de campo y cierra la lista');
        email.focus();
        input(email, 'ana@');
        name.focus();
        check(closed(email) && document.activeElement === name, 'La lista se oculta al salir del campo');
        input(email, 'ana@g');
        check(closed(email), 'Un cambio sin foco no abre sugerencias');

        email.focus();
        input(email, 'ana@@g');
        check(closed(email), 'La lista permanece cerrada después de una segunda arroba');
        input(email, 'ana@mi-organizacion.uy');
        name.focus();
        check(closed(email) && email.value === 'ana@mi-organizacion.uy' && !email.hasAttribute('aria-invalid'),
            'La validación admite un dominio que no está sugerido');

        for (const domain of excludedDomains) {
            email.focus();
            input(email, 'ana@' + domain[0]);
            check(closed(email), 'El prefijo de ' + domain + ' no abre sugerencias');

            const address = 'ana@' + domain;
            input(email, address);
            name.focus();
            check(closed(email) && email.value === address && !email.hasAttribute('aria-invalid'),
                'El correo con ' + domain + ' se conserva al escribirlo a mano');
        }

        const editSelector = '[data-contact-action="edit"][data-contact-id="41001"]';
        input(search, 'contacto ficticio de la prueba de sugerencias');
        const deadline = Date.now() + 3000;
        while (!document.querySelector(editSelector) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 30));
        }
        if (!document.querySelector(editSelector)) {
            throw new Error('El listado no mostró el contacto ficticio.');
        }

        await transition('shown.bs.modal', () => document.querySelector(editSelector).click());
        check(editEmail.value === contact.email && save.disabled && closed(editEmail), 'El modal abre sin cambios ni sugerencias');
        editEmail.focus();
        input(editEmail, 'ana@out');
        check(key(editEmail, 'Escape') && closed(editEmail) && modal.classList.contains('show') && editEmail.value === 'ana@out',
            'Escape cierra primero las sugerencias, sin cerrar el modal');
        input(editEmail, 'ana@out');
        options(editEmail)[0]?.click();
        check(editEmail.value === 'ana@outlook.com' && !save.disabled && !editEmail.hasAttribute('aria-invalid'),
            'Completar con un dominio nuevo actualiza Guardar y mantiene el correo válido');
        input(editEmail, 'ana@g');
        options(editEmail)[0]?.click();
        check(editEmail.value === contact.email && save.disabled && writes === 0,
            'Completar el dominio original vuelve a deshabilitar Guardar');
        await transition('hidden.bs.modal', () => modal.querySelector('[data-bs-dismiss="modal"]').click());

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
