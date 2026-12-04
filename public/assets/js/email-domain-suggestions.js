'use strict';

(() => {
    const domains = ['gmail.com', 'hotmail.com', 'outlook.com'];

    function setupSuggestions(input) {
        const listbox = document.getElementById(input.getAttribute('aria-controls'));
        let activeOption = null;

        function highlight(option) {
            activeOption?.setAttribute('aria-selected', 'false');
            activeOption = option;

            if (activeOption) {
                activeOption.setAttribute('aria-selected', 'true');
                input.setAttribute('aria-activedescendant', activeOption.id);
                activeOption.scrollIntoView({ block: 'nearest' });
            } else {
                input.removeAttribute('aria-activedescendant');
            }
        }

        function closeSuggestions() {
            highlight(null);
            listbox.hidden = true;
            input.setAttribute('aria-expanded', 'false');
        }

        function showSuggestions() {
            if (document.activeElement !== input || input.readOnly || input.disabled) {
                closeSuggestions();
                return;
            }

            const at = input.value.indexOf('@');
            if (at === -1 || at !== input.value.lastIndexOf('@')) {
                closeSuggestions();
                return;
            }

            const prefix = input.value.slice(at + 1).toLowerCase();
            const matches = domains.filter(domain => domain !== prefix && domain.startsWith(prefix) &&
                at + 1 + domain.length <= input.maxLength);
            if (!matches.length) {
                closeSuggestions();
                return;
            }

            highlight(null);
            listbox.replaceChildren(...matches.map((domain, index) => {
                const option = document.createElement('li');
                option.id = `${listbox.id}-${index}`;
                option.setAttribute('role', 'option');
                option.setAttribute('aria-selected', 'false');
                option.textContent = domain;
                return option;
            }));
            listbox.scrollTop = 0;
            listbox.hidden = false;
            input.setAttribute('aria-expanded', 'true');
        }

        function selectOption(option) {
            const local = input.value.slice(0, input.value.indexOf('@') + 1);
            input.value = local + option.textContent;
            closeSuggestions();
            input.focus();
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }

        input.addEventListener('input', event => {
            if (event.isComposing) {
                closeSuggestions();
                return;
            }

            // Conservar el recorte de espacios ASCII del campo de correo nativo.
            const email = input.value.replace(/^[\t\f ]+|[\t\f ]+$/g, '');
            if (email !== input.value) {
                input.value = email;
            }
            showSuggestions();
        });

        input.addEventListener('keydown', event => {
            if (event.isComposing) {
                return;
            }

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (listbox.hidden) {
                    showSuggestions();
                }
                if (!listbox.hidden) {
                    event.preventDefault();
                    const options = Array.from(listbox.children);
                    const direction = event.key === 'ArrowDown' ? 1 : -1;
                    const current = activeOption ? options.indexOf(activeOption) : (direction === 1 ? -1 : 0);
                    highlight(options[(current + direction + options.length) % options.length]);
                }
            } else if (event.key === 'Escape' && !listbox.hidden) {
                event.preventDefault();
                event.stopPropagation();
                closeSuggestions();
            } else if (event.key === 'Enter' && activeOption) {
                event.preventDefault();
                selectOption(activeOption);
            } else if (event.key === 'Tab') {
                closeSuggestions();
            } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                highlight(null);
            }
        });

        input.addEventListener('blur', closeSuggestions);
        input.form.addEventListener('submit', closeSuggestions);
        input.form.addEventListener('reset', closeSuggestions);
        input.closest('.modal')?.addEventListener('hide.bs.modal', closeSuggestions);

        // El foco queda en el campo hasta completar la selección con clic.
        listbox.addEventListener('mousedown', event => event.preventDefault());
        listbox.addEventListener('click', event => {
            const option = event.target.closest('[role="option"]');
            if (option && !listbox.hidden) {
                selectOption(option);
            }
        });
    }

    document.querySelectorAll('input[role="combobox"][inputmode="email"]').forEach(setupSuggestions);
})();
