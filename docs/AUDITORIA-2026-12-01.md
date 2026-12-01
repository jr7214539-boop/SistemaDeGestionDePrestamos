# Auditoría técnica de Nexo Crédito — 1 de diciembre de 2026

Se revisaron formularios, API, autenticación, clientes y garantes, préstamos, cobros, renovaciones, caja, fotos, temas y exportación de recibos. Las pruebas que crean operaciones se ejecutaron en bases PostgreSQL separadas; no se registraron cobros ni préstamos de prueba en la base principal.

## Cambios solicitados en la interfaz

- Los errores se muestran como avisos breves en la esquina inferior derecha, incluso en el acceso y encima de los modales. No quedan mensajes rojos debajo de los campos.
- Se bloquean los dígitos adicionales de cédulas y teléfonos. La cédula conserva ambos guiones y el teléfono se presenta como 809-984-0062.
- Los campos incompletos se notifican al salir o intentar guardar. Las validaciones también se ejecutan en el servidor; las restricciones de PostgreSQL protegen los campos cubiertos aunque se intente escribir directamente.
- El logo conserva sus partes blancas en ambos temas. El botón de subir una foto permanece blanco en reposo, al pasar el mouse y al recibir el foco.

## Fallos corregidos durante la revisión

1. El encabezado de idempotencia del cobro reemplazaba los encabezados de autenticación y JSON. Ahora se combinan correctamente.
2. Un reintento tras perder la respuesta del servidor conserva la misma clave de operación. La prueba de interfaz confirmó que devuelve el mismo recibo sin duplicar el pago. Se bloquean también envíos simultáneos desde el formulario.
3. La sugerencia del importe pendiente descontaba incorrectamente los gastos de cierre ya pagados. Ahora los incluye.
4. Los colores de Tailwind 4 impedían generar el PDF. Se convierten únicamente en la copia que se exporta. Se añadió descarga directa mediante el botón PDF y se revisaron visualmente los formatos ticket y A4.
5. Algunas fechas utilizaban UTC y podían adelantarse al día siguiente después de las 20:00 dominicanas. Apertura, renovación, vencimientos, cobros y caja usan ahora el día de República Dominicana. Las conexiones PostgreSQL fijan esa zona horaria. El recibo conserva el día de los campos DATE.
6. Caja clasificaba «Transferencia Bancaria» y «Tarjeta de Débito / Crédito» como «Otro». Ahora se acumulan en sus categorías correctas.
7. Dos garantes vinculados entre sí podían producir una consulta recursiva sin fin. La carga del garante tiene profundidad limitada.
8. Marcar el segundo teléfono como principal dejaba también el primero marcado. Se corrigió el guardado y se añadió un índice único por persona. También se impide que una persona sea su propio garante.
9. Las respuestas tardías de búsquedas de documentos, préstamos y filtros de caja podían reemplazar una selección posterior. Ahora se comprueba la secuencia de cada consulta.
10. Se protegen el último administrador activo, los correos duplicados y las sesiones con tokens mal formados. Las actualizaciones relevantes de cuentas son transaccionales.
11. Las fotos se restringen a los avatares locales y a PNG, JPEG o WebP. Se comprueban tipo, contenido inicial y tamaño en el servidor; el navegador verifica además que la imagen pueda decodificarse y limita sus dimensiones.
12. Los modales de perfil cierran con Escape, mantienen el foco dentro y lo devuelven al control anterior.
13. La API responde en JSON ante rutas inexistentes, JSON mal formado, solicitudes demasiado grandes y parámetros inválidos. Se evita que una ruta desconocida quede esperando indefinidamente.
14. El motor de amortización rechaza importes no finitos, plazos fraccionarios o fuera de rango, tasas inválidas y fechas imposibles antes de calcular.
15. El ejecutor de pruebas exige una base identificada como test/auditoria y rechaza bases ya existentes. No elimina una base preexistente para preparar las pruebas.

## Verificación realizada

- 78 de 78 pruebas originales superadas, incluidas amortización, pagos, renovaciones, permisos, sesiones, concurrencia e idempotencia.
- Pruebas compartidas de campos y 11 intentos de escritura directa inválida en PostgreSQL superados.
- 27 comprobaciones adicionales de auditoría superadas: cuentas, fotos, garantes, teléfonos, fechas, caja, cálculo, API y cobros.
- 24 comprobaciones automáticas de interfaz superadas en Chrome: temas, notificaciones, documentos, teléfonos, fotos, decimales, reintento de cobro, descarga de ambos PDF, módulos y vista móvil. No se detectaron excepciones de JavaScript en ese recorrido. El acceso incorrecto y la desconexión del cobro fueron errores provocados deliberadamente para probar su manejo.
- Comprobación final del acceso con respuesta simulada: un solo aviso emergente, sin mensaje duplicado dentro del formulario. La contraseña se envía sin recortar espacios que pudieran formar parte de ella.
- Compilación de producción completada. ESLint no informa errores; quedan advertencias de mantenimiento sobre variables sin uso y efectos de React. No se ocultaron esas advertencias ni se presentan como corregidas.
- npm audit informó 0 vulnerabilidades conocidas en las dependencias de producción y desarrollo en el momento de la consulta.
- Las 17 restricciones nc_* de la base principal están validadas, y existe el índice de teléfono principal único. Verificación final de datos: 12 clientes, 0 préstamos y 0 recibos en la base principal; las operaciones de prueba pertenecen a otra base.

## Límites y asuntos pendientes

- No se puede garantizar que un programa no tenga ningún fallo posible. Los resultados anteriores describen lo probado, no una certificación de ausencia total de errores.
- La validación de cédula/RNC comprueba estructura, longitud y valores evidentemente inválidos; no consulta el padrón de la JCE/DGII ni acredita identidad o existencia del documento.
- Se conservaron dos nombres de usuarios antiguos con dígitos. Las nuevas altas y los cambios de nombre deben cumplir la nueva regla; iniciar sesión o editar otros datos no modifica esos nombres automáticamente.
- El correo SMTP no está configurado en este equipo. No se realizó ningún envío de correo ni de WhatsApp. La entrega por servicios externos, el diálogo nativo de compartir, la impresión física y la disponibilidad de mapas/geocodificación requieren sus propias condiciones de funcionamiento.
- La revisión fue técnica. No certifica contratos ni cumplimiento legal para una operación financiera real.
- La demostración visible del sistema queda pendiente del aviso del usuario.

Referencia técnica de la corrección de exportación: [opción onclone de html2canvas](https://html2canvas.hertzen.com/configuration), utilizada para preparar la copia del documento sin cambiar su apariencia en pantalla.
