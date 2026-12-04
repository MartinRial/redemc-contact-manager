# Proceso de desarrollo asistido por inteligencia artificial

## Herramientas utilizadas

Durante el desarrollo utilicé dos herramientas de inteligencia artificial:

- **ChatGPT:** para planificar el desarrollo, analizar alternativas arquitectónicas, comprender conceptos de PHP, PDO y Docker, y revisar decisiones técnicas.
- **OpenAI Codex:** para asistir en la implementación de funcionalidades, inspeccionar el repositorio, identificar errores y ejecutar pruebas automatizadas y de regresión.

También realicé pruebas manuales en el entorno local y en Railway. Durante el desarrollo incorporé mejoras como el autocompletado de dominios de correo, la limpieza del formulario y la deshabilitación del botón Guardar cambios mientras el formulario de edición conserva sus valores originales.

## Prompts representativos

Estos ejemplos resumen tres consultas realizadas durante el desarrollo:

1. «Ayudame a diseñar una aplicación PHP con arquitectura por capas, separación de responsabilidades e inversión de dependencias, evitando complejidad innecesaria».
2. «Implementá la edición y eliminación de contactos respetando la arquitectura existente, reutilizando las validaciones y trabajando en una rama independiente para no afectar la versión estable».
3. «Auditá el proyecto contra la consigna, reproducí casos límite, clasificá los errores encontrados y ejecutá pruebas de regresión sobre una base de datos aislada».

## Una propuesta que corregí

En una primera implementación, después de registrar un contacto correctamente, la interfaz realizaba una nueva consulta GET para actualizar el listado.

Las pruebas mostraron que, si esa consulta fallaba, el contacto quedaba guardado en MySQL, pero no aparecía inmediatamente en pantalla.

Ajusté la interfaz para mostrar el contacto confirmado por el POST y ofrecer un reintento si fallaba la sincronización.

Posteriormente, las pruebas detectaron que una respuesta HTTP exitosa con un JSON incompleto también podía generar inconsistencias. Por este motivo, se incorporaron comprobaciones adicionales antes de actualizar la interfaz o limpiar el formulario.

## Aprendizajes

Esta prueba me permitió aplicar conocimientos de arquitectura, bases de datos y desarrollo web utilizando un stack con el que tenía menos experiencia.

Aprendí a trabajar con PHP y PDO, gestionar dependencias mediante Composer y desplegar una aplicación con Docker y MySQL en Railway.

También reforcé la importancia de validar los datos en el servidor, contemplar errores de comunicación y ejecutar pruebas de regresión antes de integrar nuevas funcionalidades.

Utilicé la inteligencia artificial como herramienta de apoyo, procurando comprender las soluciones propuestas, contrastarlas con los requisitos y verificar su funcionamiento antes de incorporarlas al proyecto.