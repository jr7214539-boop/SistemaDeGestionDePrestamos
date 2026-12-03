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

## Seguimiento — 2 de diciembre de 2026

- La vista de préstamos ahora reúne las acciones «Nuevo préstamo» y «Tipos de préstamo» con el título y la descripción del módulo, en lugar de dejarlas en una fila separada.
- Las vistas principales se cargan bajo demanda. En la compilación de producción, el paquete inicial de JavaScript quedó en 340.78 kB (100.76 kB gzip), frente a los 516.76 kB previos. El mapa de clientes sigue siendo una dependencia grande, pero se carga bajo demanda al abrir el componente del mapa.
- Se uniformó la paleta verde clara de las pantallas operativas y los modales, sin aplicar estos cambios al dashboard.
- Nueva verificación local: 86/86 pruebas funcionales y 31 comprobaciones adicionales superadas; ESLint y compilación de producción terminaron correctamente. La compilación conserva una advertencia por el tamaño del módulo del mapa y su worker.
- En la inspección visual del 2 de diciembre en Chrome se revisaron Dashboard, Clientes, Préstamos, Cobranza, Renovaciones, Caja y Consultas en modo oscuro, y Clientes, Caja y Consultas en modo claro. Se confirmó que las acciones de préstamos quedaron alineadas con su encabezado y que los fondos verdes suaves se aplican a las vistas operativas.
- Esa inspección detectó que el encabezado compartido mantenía texto y logo blancos sobre fondo claro. Se restauró el encabezado verde de marca en el modo claro de las vistas operativas, con navegación, iconos y perfil en blanco para conservar el contraste; el dashboard conserva su encabezado y diseño. La captura posterior confirmó legibilidad en modo claro y se restauró el modo oscuro al finalizar.
- En Clientes, el hover global de las tablas aclaraba la fila en modo oscuro y dejaba texto blanco con poco contraste. Se limitó el resaltado de filas al verde oscuro del tema y se confirmó visualmente en Chrome.
- Se dejó el componente compartido de listados como tabla convencional, con separadores de fila discretos y un contorno exterior redondeado; el tema oscuro conserva el verde y el modo claro usa bordes verdes tenues.
- Se ajustó a un verde más oscuro el fondo de las filas y el encabezado; tras revisar el extremo derecho, el contorno del marco quedó en verde profundo de bajo contraste y con fondo alineado al cuerpo de la tabla.
- Se integraron los extremos de la tabla con esquinas superiores e inferiores redondeadas, incluyendo la columna de acciones, para que el encabezado no quede como un bloque separado.
- Se eliminó el espacio visual reservado al scrollbar del contenedor de tabla; el desplazamiento horizontal se mantiene disponible sin dejar una franja junto a «Acciones».
- Se alinearon las tablas oscuras de módulos con la paleta del listado del dashboard: encabezado #18211e, filas #121816, separadores #26332e y hover #1a2420.
- Se diferenciaron y compactaron las acciones de la consulta de préstamos: detalle neutro, cobro como acción primaria y renovación como acción secundaria, manteniendo editar como icono discreto.
- Se reorganizó el modal de detalle del préstamo en resumen de cliente, métricas, barra de acciones y cronograma tabular con estados diferenciados; su tema oscuro comparte los tonos del dashboard y en móvil apila las métricas.
- Nueva compilación de producción y ESLint completados correctamente después de la corrección visual. La suite funcional de este seguimiento fue ejecutada antes del último ajuste CSS y permaneció en 86/86; el ajuste no modifica lógica de negocio. La compilación mantiene la advertencia de tamaño del mapa y su worker, que se cargan al usar el mapa.
- Este seguimiento no incluye una prueba real de envío SMTP/WhatsApp, servicios externos de mapas, impresora física ni certificación legal; permanecen condicionados por credenciales, disponibilidad y revisión profesional.
