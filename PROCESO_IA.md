# Proceso de desarrollo asistido por inteligencia artificial

## Herramientas y uso

Usé **ChatGPT** para discutir la arquitectura por capas, considerar alternativas en PHP y jQuery, revisar código y resolver problemas de interfaz. Usé **OpenAI Codex** para inspeccionar el repositorio, reproducir fallos, implementar cambios localizados y ejecutar pruebas de regresión en entornos descartables. El trabajo incluyó la revisión del CRUD, las validaciones y el comportamiento ante respuestas incompletas de la API.

## Tres prompts representativos

Resumí las consultas para mostrar qué buscaba en cada etapa.

1. «Guiame en el diseño de una aplicación PHP con separación de responsabilidades e inversión de dependencias, manteniendo una estructura sencilla de mantener».
2. «Auditá el repositorio contra la consigna. Reproducí casos límite, clasificá los hallazgos y distinguí qué probaste de lo que quedó sin comprobar. Usá un entorno local aislado».
3. «Corregí las respuestas HTTP incompletas, alineá la validación del correo con PHP y verificá que los datos inválidos se rechacen aunque MySQL esté caído. Repetí la regresión con los mismos criterios y dejá intacto Railway».

## Una propuesta que corregí

La primera solución asistida refrescaba el listado con GET después de registrar un contacto. Si ese GET fallaba, la fila quedaba guardada en MySQL pero no aparecía en el listado. Corregí el flujo para mostrar el contacto confirmado por el POST y ofrecer un reintento de lectura cuando falla la sincronización. La auditoría posterior mostró otro caso límite, un POST con código de éxito y JSON incompleto. A partir de ese hallazgo se añadió la comprobación de la respuesta antes de limpiar el formulario.

## Aprendizaje

Aprendí que un código HTTP exitoso es insuficiente para confirmar una operación desde la interfaz. También comprobé el valor de separar la validación de los datos de la conexión a MySQL y de repetir los mismos casos con respuestas reales y simuladas. Las sugerencias de IA sirvieron para proponer cambios y ampliar la cobertura. Revisé sus decisiones contra la consigna, el código y la evidencia de las pruebas.
