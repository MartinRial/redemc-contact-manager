/*
 * Abrí la aplicación local y esperá a que cargue el listado. Evaluá este
 * archivo completo en la consola del navegador. Las solicitudes de contactos
 * se sustituyen por respuestas en memoria. Recargá la página al terminar.
 */
(function testFormValidationSummary() {
    'use strict';

    const $ = window.jQuery;
    const form = document.querySelector('#contact-form');
    const message = document.querySelector('#form-message');
    if (!$ || !form || !message) {
        throw new Error('El formulario de alta debe estar cargado.');
    }

    const name = form.elements.namedItem('name');
    const email = form.elements.namedItem('email');
    const phone = form.elements.namedItem('phone');
    const passed = [];
    const originalAjax = $.ajax;
    const contact = {name: 'Ana Prueba', email: 'ana@example.test', phone: '099123456'};
    const record = {...contact, id: 41001, createdAt: '2026-01-01T12:00:00Z'};
    const validationSummary = 'Revisá los campos indicados.';
    const duplicateMessage = 'El correo electrónico ya está registrado.';
    let writes = 0;
    let writeRequest;
    let requestBody;

    function check(condition, description) {
        if (!condition) {
            throw new Error(description);
        }
        passed.push(description);
    }

    function change(field, value, type = 'input') {
        field.value = value;
        field.dispatchEvent(new Event(type, {bubbles: true}));
    }

    function submit() {
        form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
    }

    function fillContact() {
        change(name, contact.name);
        change(email, contact.email);
        change(phone, contact.phone);
    }

    $.ajax = function (options) {
        if (new URL(options.url, location.href).pathname !== '/api/contacts/') {
            return originalAjax.apply(this, arguments);
        }

        const deferred = $.Deferred();
        if (options.method === 'POST') {
            writes++;
            requestBody = JSON.parse(options.data);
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
        change(name, contact.name);
        change(email, 'incorrecto');
        change(phone, '0912');
        submit();
        check(writes === 0 && message.textContent.includes(validationSummary) &&
            email.getAttribute('aria-invalid') === 'true' && phone.getAttribute('aria-invalid') === 'true',
            'El intento inválido indica los dos campos y no envía una solicitud');

        change(phone, contact.phone);
        check(message.textContent.includes(validationSummary) &&
            email.getAttribute('aria-invalid') === 'true' && !phone.hasAttribute('aria-invalid'),
            'Corregir un solo campo mantiene el aviso mientras haya otro error');

        change(email, contact.email);
        check(!message.textContent.includes(validationSummary) && !form.querySelector('.is-invalid'),
            'Al corregir el último campo desaparece el aviso junto con el error del campo');

        change(email, 'incorrecto');
        submit();
        change(email, contact.email, 'change');
        check(!message.textContent.includes(validationSummary) && !form.querySelector('.is-invalid'),
            'Al corregir el último campo con un evento change desaparece el aviso');
        check(writes === 0, 'La corrección de los campos no envía el alta automáticamente');

        submit();
        check(writes === 1 && requestBody.email === contact.email && requestBody.phone === contact.phone,
            'Volver a pulsar Registrar envía los datos corregidos');
        writeRequest.resolve({success: true, message: 'Contacto registrado correctamente.', data: record});
        check(message.textContent.includes('Contacto registrado correctamente.') && !name.value && !email.value,
            'El alta válida muestra la confirmación y limpia el formulario');

        fillContact();
        submit();
        writeRequest.reject({status: 409, responseJSON: {message: duplicateMessage, errors: {email: duplicateMessage}}}, 'error');
        change(email, 'ana.nueva@example.test');
        check(message.textContent.includes(duplicateMessage) && !email.hasAttribute('aria-invalid'),
            'Corregir un campo no elimina el mensaje de duplicado de la API');

        submit();
        writeRequest.reject({status: 503}, 'error');
        change(name, 'Ana Editada');
        check(message.querySelector('.alert-warning') && message.textContent.includes('No se pudo confirmar'),
            'Editar el formulario conserva la advertencia de un alta incierta');

        return {passed, count: passed.length};
    } finally {
        $.ajax = originalAjax;
    }
})();
