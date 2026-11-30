# AGENTS.md — Reglas Estrictas de Desarrollo y Convenciones del Sistema

Este documento define la **fuente única de verdad**, las directrices técnicas, académicas y arquitectónicas para cualquier agente o desarrollador que trabaje en el **Sistema de Gestión de Préstamos Personales (SGP)**, basado fielmente en el documento de especificación académica del curso.

---

## 1. Objetivo del Proyecto
Diseñar y construir una aplicación web completa para la gestión de préstamos personales. El sistema permite:
1. Registrar clientes y garantes con búsqueda automática bidireccional.
2. Mantenimiento auxiliar de tipos de préstamo (seleccionables y creables in-situ).
3. Aperturar préstamos con su tabla de amortización virtual calculada al céntimo ($0.00 de balance final).
4. Cobrar cuotas mediante recibos de ingreso con 3 modalidades de pago y generación de documentos imprimibles (POS 80mm y A4) y compartibles.
5. Renovar préstamos activos unificando de 1 a 3 préstamos en una única transacción atómica.

---

## 2. Lineamientos Generales y Reglas de Calidad
- **Tecnología:** Frontend en React 19 + Vite (`npm create vite@latest` con plantilla `react` y componentes `.jsx`). Estilos con Tailwind CSS (`@tailwindcss/vite`). Backend en Node.js (v20+) con Express en ESM (`"type": "module"`). Base de datos relacional PostgreSQL 18 mediante `pg`, con pool de conexiones, claves foráneas, transacciones ACID y soporte para savepoints anidados.
- **Convención de «Modificar»:** En todos los módulos, modificar significa abrir un modal de consulta (`<ModalDeConsulta />`) dotado de buscador predictivo y lista, del cual se selecciona la entidad ya sea con **doble clic** sobre la fila o con **un clic sobre la fila y luego el botón Agregar/Seleccionar**. Los datos de la entidad se cargan en el formulario para editarlos.
- **Integridad y Borrado Lógico:** Llaves primarias y foráneas, restricciones de unicidad y tipos de datos adecuados. **Los registros maestros (clientes, préstamos, tipos de préstamo) no se eliminan con DELETE físico; se inactivan o cambian de estado** (`Activo`, `Inactivo`, `Saldado`, `Renovado`).
- **Transacciones Atómicas:** Toda operación que afecte varias tablas (guardar préstamo con sus cuotas, aplicar un recibo, procesar una renovación) debe ejecutarse de forma estrictamente atómica (`BEGIN / COMMIT / ROLLBACK`).
- **Validaciones Dobles:** Se validan en el cliente (UX reactiva inmediata) y en el servidor (integridad estricta). Errores mostrados con mensajes claros.
- **Auditoría Básica:** Cada tabla de movimiento incluye usuario, fecha y hora de creación (`usuario_creacion`, `fecha_creacion`).
- **Ámbito de Variables y Seguridad:** Control estricto del ámbito de variables (`const` y `let`; prohibido `var` o variables globales no encapsuladas). Sin variables sensibles por consola (`console.log`) en producción.
- **Inviolabilidad de Librerías:** Nunca editar archivos dentro de `node_modules/`.
- **Regla de Documentación de Tablas:** En cada módulo se listan las tablas que lo componen; si una tabla ya fue mencionada, solo se nombra.
- **Conocimiento > Documentación:** La defensa y dominio práctico del sistema es el criterio primordial de evaluación.

---

## 3. Especificaciones de Módulos y Reglas de Negocio

### Módulo 1: Registro de Clientes y Garantes
- **Procesos:** Crea y modifica clientes; no los elimina (cambio de estado Activo/Inactivo).
- **Secciones del Formulario:**
  - *Datos Generales:* Tipo de documento (RNC, Pasaporte o Cédula), número de documento (único en el sistema con validación de máscara/formato), nombres, apellidos, nacionalidad, fecha de nacimiento, estado civil, correo electrónico.
  - *Dirección:* Dirección donde vive, referencias/indicaciones de llegada y geolocalización residencial opcional (latitud, longitud, precisión y fecha de captura).
  - *Teléfonos:* Uno o varios números, tipo (celular, casa, trabajo) y uno marcado como principal.
  - *Datos Crediticios:* Límite de crédito y clasificación del cliente (Excelente, Bueno, Regular / A, B, C).
  - *Garante:* Mismos datos que el cliente (documento, nombres, dirección, teléfono, correo, etc.).
  - *Datos Laborales:* Nombre de empresa, ocupación/cargo, tiempo laborando, sueldo, teléfono y dirección del trabajo.
  - *Familiares (Opcional):* Familiar cercano y familiar que no convive (nombre, parentesco, teléfono, dirección).
  - *Referencias Personales (Opcional):* Tres referencias con nombre y teléfono.
- **Funcionalidades Obligatorias:**
  - **Búsqueda del Garante por Documento:** Al digitar el documento del garante:
    (a) Valida que no sea el mismo documento del cliente que se está registrando.
    (b) Consulta si ya existe en el sistema: si existe, se autocompletan sus datos en **modo solo lectura**; si no existe, se completan manualmente y se guarda como nuevo registro.
  - **Búsqueda Inversa (Cliente que ya es Garante):** Al digitar el documento del cliente, si ese documento ya existe registrado como garante de otra persona, el sistema carga automáticamente sus datos en el formulario para no digitarlos dos veces. Un mismo registro de persona cumple ambos roles sin duplicarse.
- **Tablas:** `tipos_documento`, `nacionalidades`, `clientes`, `clientes_telefonos`, `clientes_garantes`, `clientes_familiares`, `clientes_laborales`, `clientes_referencias`.

---

### Módulo Auxiliar: Tipos de Préstamo
- **Procesos:** Mantenimiento que crea y modifica tipos de préstamo (Personal, Vehículo, Comercial, Hipotecario, Consolidación).
- **Valor Adicional Implementado:** En la ventana de apertura de préstamos, el campo "Tipo de préstamo" permite seleccionar uno existente o crearlo in-situ desde un modal auxiliar sin salir de la pantalla.
- **Tabla:** `tipos_prestamo` (id, nombre, descripcion, estado, auditoría).

---

### Módulo 2: Apertura de Préstamos y Motor de Amortización
- **Procesos:** Selección de cliente mediante `<ModalDeConsulta />` y captura de parámetros:
  - Monto, plazo (número de cuotas) y tasa de interés mensual nominal.
  - **9 Tipos de Plazo:** Diario, Interdiario (cada 2 días), Semanal, Intersemanal (cada 14 días), Quincenal, Mensual, Trimestral, Semestral, Anual.
  - **3 Tipos de Amortización:**
    1. *Saldo Absoluto:* Capital e interés iguales en todas las cuotas.
    2. *Saldo Insoluto:* Cuota fija constante (sistema francés); capital creciente e interés decreciente sobre saldo pendiente.
    3. *Saldo Fijo:* En la apertura solo se genera la primera cuota; las siguientes se generan al saldarse la anterior.
  - **Mora:** Configurable como porcentaje (%) o monto fijo ($).
  - **Seguro:** Modalidad fija (monto fijo por cuota) o repartida (monto total prorrateado entre las cuotas).
  - **Gasto de Cierre:** Monto de gastos legales. Si se marca *financiar gasto de cierre*, no se descuenta del desembolso sino que se suma a las cuotas repartido en partes iguales; si no se financia, $\text{Desembolso} = \text{Monto} - \text{Gasto de cierre}$.
  - **Filtro Diario:** Opción de incluir o excluir sábados y domingos (los días excluidos se saltan al calcular el cronograma).
  - **Fecha del Primer Pago:** Calculada por defecto según el plazo (editable por el usuario).
  - **Validación de Capacidad:** El monto no puede superar el límite de crédito disponible del cliente ($\text{Límite} - \text{Deuda activa}$).
  - **Fórmula de Tasa del Período:** $i = (\text{tasa} / 100) \times (\text{días del período} / 30)$.
  - **Ajuste de Céntimos:** Ajuste automático en la última cuota para que el balance pendiente cierre exactamente en **$0.00**.
  - **Tabla Virtual:** Proyección interactiva previa a guardar (número de cuota, capital, interés, seguro, valor cuota, fecha de pago, balance, cuotas restantes).
- **Tablas:** `prestamos` (cabecera), `prestamos_cuotas` (detalle). Clientes y tipos de préstamo ya descritos.

---

### Módulo 3: Recibo de Ingresos (Cobranza)
- **Procesos:** Selección del préstamo mediante `<ModalDeConsulta />` (búsqueda por cliente o número de contrato). Habilita consulta de historial de pagos, cuotas, balance y mora pendiente.
- **Tres Modalidades de Pago:**
  1. *Pago Normal:* Aplicación en cascada a las cuotas más antiguas pendientes. Dentro de cada cuota el orden de prelación estricto es:
     $$\text{Seguro} \longrightarrow \text{Mora} \longrightarrow \text{Gasto de Cierre} \longrightarrow \text{Interés} \longrightarrow \text{Capital}$$
  2. *Abono a Capital:* Reduce directamente el capital pendiente ($C' = C - A$) y recalcula las cuotas futuras no vencidas. Bloqueado si el préstamo presenta mora pendiente sin saldar o si el abono supera el capital pendiente. Modalidades:
     - Reducir el valor de la cuota (mantiene la cantidad de cuotas futuras $n'$).
     - Reducir el plazo (mantiene el valor de cuota y liquida cuotas finales).
  3. *Gestión de Mora:* El monto recibido afecta únicamente la mora acumulada sin tocar interés, seguro ni capital.
- **Comprobantes Imprimibles y Compartición:**
  - Formato **POS 80mm** (ticket térmico con membrete, desglose y firmas).
  - Formato **A4** (hoja membretada corporativa).
  - Integración para imprimir vía `@media print`, compartir por WhatsApp (mensaje formateado) y Web Share API / Correo electrónico.
- **Tablas:** `recibos_ingreso` (cabecera), `recibos_ingreso_detalle` (detalle). Préstamos, cuotas y clientes ya descritos.

---

### Módulo 4: Renovación de Préstamos
- **Procesos:**
  - Selección obligatoria del cliente mediante `<ModalDeConsulta />`.
  - Consulta de sus préstamos activos y selección de 1 a 3 préstamos para renovar.
  - Selección individual de la **base de saldo a cancelar**:
    1. *Capital Pendiente:* Solo el capital insoluto (100% condonación de intereses futuros proyectados no devengados).
    2. *Balance a la Fecha:* Capital, interés, seguro y mora exigibles hasta hoy.
    3. *Balance General:* Totalidad pendiente, incluyendo intereses futuros.
  - Cálculo del nuevo préstamo idéntico a apertura.
  - $\text{Desembolso Final Neto} = \text{Desembolso del nuevo préstamo} - \sum(\text{Saldos seleccionados})$.
  - Validación: El monto del nuevo préstamo no puede ser menor a la suma de los saldos seleccionados.
  - **Transacción Atómica Unificada:**
    (a) Se generan recibos de cancelación por cada préstamo saldado (registrando la condonación/descuento si aplica).
    (b) Los préstamos anteriores pasan a estado `Renovado`.
    (c) Se apertura el nuevo préstamo con su cronograma de cuotas vinculado.
- **Tablas:** `renovaciones` (cabecera), `renovaciones_detalle` (detalle). Préstamos, cuotas, recibos y clientes ya descritos.

---

## 4. Entregables y Datos de Prueba Requeridos
- **Catálogos Completos:** 3 tipos de documento, 5 nacionalidades, 9 tipos de plazo, 5 tipos de préstamo, 3 tipos de amortización.
- **Mínimo 10 Clientes:** El sistema cuenta con **12 clientes dominicanos y extranjeros** con garantes cruzados, teléfonos, laborales, familiares y 3 referencias personales por cliente.
- **Mínimo 5 Tipos de Plazo:** El sistema incluye **9 tipos de plazo**.
- **Mínimo 8 Préstamos en Distintos Estados:** El script de inicialización (`npm run seed`) genera 8 préstamos:
  1. `#PREST-2026-0001`: Insoluto, Mensual, Activo con 2 cuotas pagadas normalmente.
  2. `#PREST-2026-0002`: Absoluto, Quincenal, Vencido con mora acumulada.
  3. `#PREST-2026-0003`: Saldo Fijo, Semanal, Cuota 1 saldada y Cuota 2 autogenerada dinámicamente.
  4. `#PREST-2026-0004`: Insoluto, Mensual, con Abono a Capital de RD$ 50,000 aplicado y cuotas recalculadas.
  5. `#PREST-2026-0005`: Absoluto, Intersemanal, Totalmente SALDADO.
  6. `#PREST-2026-0006`: Diario excluyendo sábados y domingos (salto de fin de semana).
  7. `#PREST-2026-0007`: Hipotecario, Trimestral, Insoluto, Activo.
  8. `#PREST-2026-0008`: Absoluto, Quincenal, con gastos de cierre financiados en cuotas.
