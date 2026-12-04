/*
 * Abrí la aplicación local y esperá a que cargue el listado. Evaluá este
 * archivo en la consola del navegador. La prueba simula la API con datos
 * ficticios en memoria. Recargá la página al terminar.
 */
(function testClearContactForm() {
    'use strict';

    const $ = window.jQuery;
    const form = document.querySelector('#contact-form');
    const clear = document.querySelector('#clear-contact-form');
    const message = document.querySelector('#form-message');

    if (!$ || !form || !clear || !message) {
        throw new Error('El formulario de alta debe estar cargado.');
    }

    const name = form.elements.namedItem('name');
    const email = form.elements.namedItem('email');
    const phone = form.elements.namedItem('phone');
    const suggestions = document.getElementById(email.getAttribute('aria-controls'));
    const contact = {name: 'Ana Prueba', email: 'ana@example.test', phone: '099123456'};
    const record = {...contact, id: 41001, createdAt: '2026-01-01T12:00:00Z'};
    const passed = [];
    const originalAjax = $.ajax;
    const requests = [];
    let writeRequest;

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

    function fillContact() {
        input(name, contact.name);
        input(email, contact.email);
        input(phone, contact.phone);
    }

    function submit() {
        form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    }

    function isEmpty() {
        return [name, email, phone].every(field => field.value === '');
    }

    $.ajax = function (options) {
        if (new URL(options.url, location.href).pathname !== '/api/contacts/') {
            return originalAjax.apply(this, arguments);
        }

        requests.push(options.method);
        const deferred = $.Deferred();

        if (options.method === 'POST') {
            writeRequest = deferred;
        } else if (options.method === 'GET') {
            deferred.resolve({
                success: true,
                data: {contacts: [record], page: 1, pageSize: 8, total: 1, totalPages: 1}
            });
        } else {
            throw new Error('Método inesperado durante la prueba: ' + options.method);
        }

        return deferred.promise({abort: () => deferred.reject({status: 0}, 'abort')});
    };

    try {
        check(clear.type === 'button' && clear.getAttribute('aria-label') === 'Limpiar formulario',
            'Limpiar tiene nombre accesible y no es un botón de envío');
        check(isEmpty() && clear.disabled, 'Limpiar se deshabilita con el formulario vacío');

        input(phone, '0912');
        check(!clear.disabled, 'Un solo campo con contenido habilita Limpiar');
        input(phone, '');
        check(clear.disabled, 'Borrar el contenido a mano vuelve a deshabilitar Limpiar');

        input(name, '123');
        input(phone, '0912');
        input(email, 'correo incorrecto');
        submit();
        email.focus();
        input(email, 'ana@out');
        check(form.querySelector('.is-invalid') && message.querySelector('.alert-danger'),
            'El formulario muestra los errores por campo y el aviso general');
        check(!suggestions.hidden && email.getAttribute('aria-expanded') === 'true',
            'Las sugerencias están abiertas antes de limpiar');

        clear.click();

        check(isEmpty() && clear.disabled, 'Limpiar vacía los tres campos y vuelve a deshabilitarse');
        check(!form.querySelector('.is-invalid, [aria-invalid]') &&
            [...form.querySelectorAll('.invalid-feedback')].every(feedback => !feedback.textContent.trim()) &&
            !message.textContent.trim(), 'Limpiar restablece la validación y el aviso general');
        check(suggestions.hidden && email.getAttribute('aria-expanded') === 'false',
            'Limpiar cierra las sugerencias de correo');
        check(document.activeElement === name, 'Limpiar devuelve el foco al nombre');
        check(requests.length === 0, 'Limpiar no realiza solicitudes HTTP');

        fillContact();
        submit();
        check(requests.join() === 'POST' && clear.disabled, 'Limpiar queda bloqueado mientras el registro está en curso');
        clear.click();
        check(name.value === contact.name && email.value === contact.email && phone.value === contact.phone,
            'El botón bloqueado conserva el borrador en curso');

        const duplicate = 'El correo electrónico ya está registrado.';
        writeRequest.reject({status: 409, responseJSON: {message: duplicate, errors: {email: duplicate}}}, 'error');
        check(!clear.disabled && name.value === contact.name && email.value === contact.email &&
            phone.value === contact.phone && message.textContent.includes(duplicate),
            'Un fallo conserva el borrador y vuelve a habilitar Limpiar');

        clear.click();
        check(isEmpty() && clear.disabled && !message.textContent.trim() && requests.join() === 'POST',
            'Limpiar también retira el error del servidor sin emitir otra solicitud');

        fillContact();
        submit();
        writeRequest.resolve({success: true, message: 'Contacto registrado correctamente.', data: record});
        check(isEmpty() && clear.disabled && message.textContent.includes('Contacto registrado correctamente.'),
            'Un registro exitoso deja Limpiar deshabilitado y muestra la confirmación');

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
