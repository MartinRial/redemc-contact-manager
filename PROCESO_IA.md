# Proceso de desarrollo asistido por inteligencia artificial

## 1. Herramientas utilizadas

Durante el desarrollo utilicé ChatGPT y OpenAI Codex como herramientas de apoyo técnico.

- **ChatGPT:** lo utilicé para discutir decisiones arquitectónicas, comprender tecnologías del stack, analizar alternativas de implementación, generar y revisar código, resolver errores y mejorar la interfaz.
- **Codex:** lo utilicé principalmente para realizar auditorías técnicas del repositorio, identificar problemas de seguridad y robustez, ejecutar pruebas y detectar posibles regresiones.

Mi metodología consistió en avanzar por etapas, procurando comprender las soluciones propuestas antes de incorporarlas y verificando su funcionamiento mediante pruebas.

## 2. Prompts relevantes

A continuación, presento tres consultas representativas del proceso, resumidas a partir de los prompts utilizados:

**Diseño de arquitectura**

> Actúa como arquitecto de software y guíame en la construcción de una aplicación PHP con separación de responsabilidades, inversión de dependencias y una estructura mantenible, evitando complejidad innecesaria.

**Auditoría técnica**

> Realiza una auditoría integral del repositorio. Evalúa arquitectura, seguridad, rendimiento, mantenibilidad y cumplimiento de la consigna. Clasifica los hallazgos por severidad y justifica las recomendaciones.

**Pruebas de regresión**

> Verifica las correcciones implementadas después de la primera auditoría. Ejecuta pruebas funcionales, de concurrencia, seguridad y recuperación ante fallos, utilizando un entorno aislado y sin modificar los archivos del proyecto.

## 3. Propuesta corregida

Una de las primeras implementaciones asistidas por IA actualizaba el listado mediante una solicitud GET después de registrar exitosamente un contacto.

Durante la auditoría detectamos que, si el registro se completaba correctamente pero fallaba la consulta posterior, el contacto no aparecía inmediatamente en pantalla, aunque estuviera almacenado en MySQL.

Decidí corregir este comportamiento utilizando directamente el contacto confirmado por la respuesta del POST, incorporándolo al listado y sincronizando posteriormente los datos. También agregué una opción de reintento ante fallos de consulta.

La corrección permitió diferenciar un registro exitoso de un problema de sincronización, evitando que el usuario interpretara incorrectamente el estado de la operación.

## 4. Aprendizajes obtenidos

Este proyecto me permitió trasladar conocimientos previos de arquitectura y desarrollo de software a un stack diferente, profundizando en PHP, PDO, jQuery y Docker.

También reforcé la importancia de validar los datos en el servidor, garantizar la integridad mediante restricciones de base de datos y contemplar escenarios de concurrencia y fallos de comunicación.

Uno de los principales aprendizajes fue comprender que una aplicación puede funcionar correctamente en condiciones normales y, aun así, presentar problemas ante situaciones excepcionales.

La inteligencia artificial me permitió acelerar el desarrollo y ampliar el análisis técnico, pero también comprobé la importancia de revisar sus propuestas, cuestionar las decisiones y verificar los resultados mediante pruebas reales.