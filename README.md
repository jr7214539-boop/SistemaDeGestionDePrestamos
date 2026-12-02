# Sistema de Gestión de Préstamos Personales (SGP)
**Asignatura:** Desarrollo Web  
**Arquitectura:** Full-Stack Modular (Node.js + Express + React 19 + Tailwind CSS + PostgreSQL ACID)

---

## 1. Visión General del Proyecto
El **Sistema de Gestión de Préstamos Personales (SGP)** es una plataforma web integral, robusta y de alto rendimiento diseñada bajo estándares bancarios y fintech para la administración completa del ciclo de vida crediticio:
1. **Módulo 1: Registro de Clientes y Garantes** (búsqueda automática, búsqueda inversa, validación de Cédula/RNC/Pasaporte, teléfonos dinámicos, geolocalización residencial opcional con consentimiento, laborales, familiares y 3 referencias obligatorias).
2. **Módulo Auxiliar: Tipos de Préstamo** (mantenimiento y creación in-situ al momento de aperturar préstamos).
3. **Módulo 2: Apertura de Préstamos** (cálculo de amortizaciones por Saldo Absoluto, Saldo Insoluto y Saldo Fijo, 9 tipos de plazo, exclusión de fines de semana en diario, financiamiento de gastos de cierre, seguro fijo/repartido y tabla virtual).
4. **Módulo 3: Recibo de Ingresos (Cobranza)** (tres modalidades de pago: normal en cascada, abono a capital con recálculo de cuotas futuras o plazo, y gestión exclusiva de mora; impresión en formatos POS 80mm y A4, compartir por WhatsApp, Web Share API y correo).
5. **Módulo 4: Renovación de Préstamos** (unificación de hasta 3 préstamos activos, 3 bases de saldo seleccionables, condonación de intereses futuros, validación de desembolso neto y ejecución en una sola transacción atómica).

---

## 2. Tecnologías y Principios de Diseño
- **Backend:** Node.js (v20+) con Express.js en módulos ECMAScript (ESM).
- **Base de Datos:** PostgreSQL 18 mediante `pg`, pool de conexiones, claves foráneas y **transacciones ACID con savepoints anidados**.
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons.
- **Convención de "Modificar":** En todos los módulos, modificar se realiza a través de un **Modal de Consulta** con buscador en tiempo real, selección por clic + botón o por doble clic sobre la fila.
- **Integridad y Auditoría:** Los registros maestros nunca se eliminan físicamente (inactivación lógica mediante campo `estado`). Cada movimiento almacena `usuario_creacion` y `fecha_creacion`. Control estricto de variables sensibles sin exposición en consola.

---

## 3. Estructura del Proyecto
```
SistemaDeGestionDePrestamos/
├── database/
│   ├── schema_postgresql.sql# Script DDL PostgreSQL de tablas, restricciones e índices
│   ├── seed.sql             # Script DML con catálogos, 12 clientes y datos de prueba
│   ├── seed.js              # Inicializador y generador de los 8 préstamos de prueba
│   └── prestamos.sqlite     # Respaldo histórico SQLite; ya no es la base operativa
├── src/
│   ├── server/
│   │   ├── index.js         # Servidor Express principal y servidor de archivos estáticos
│   │   ├── db/
│   │   │   └── database.js  # Pool PostgreSQL, inicialización y runner de transacciones
│   │   ├── routes/
│   │   │   └── api.js       # Endpoints RESTful para todos los módulos
│   │   ├── services/
│   │   │   ├── clienteService.js      # Lógica de clientes, garantes y búsquedas cruzadas
│   │   │   ├── tipoPrestamoService.js # Mantenimiento de tipos de crédito
│   │   │   ├── prestamoService.js     # Motor financiero y apertura de préstamos
│   │   │   ├── reciboService.js       # Cobranza, cascada de pagos y abono a capital
│   │   │   └── renovacionService.js   # Transacción de renovación y cancelación
│   │   └── utils/
│   │       ├── calculations.js        # Fórmulas de amortización, redondeo y fechas
│   │       └── validators.js          # Validaciones de formato de documento (Cédula/RNC)
│   └── client/
│       ├── main.jsx         # Punto de entrada de React
│       ├── App.jsx          # Shell principal, navegación y notificaciones Toast
│       ├── index.css        # Tailwind CSS y reglas de impresión (@media print POS/A4)
│       ├── services/
│       │   └── api.js       # Cliente HTTP de consumo de API
│       ├── components/
│       │   ├── Modal.jsx              # Componente base de modal accesible
│       │   ├── ModalDeConsulta.jsx    # Modal de consulta según convención de la materia
│       │   ├── ReciboModal.jsx        # Comprobante imprimible (POS 80mm / A4) y compartir
│       │   └── TiposPrestamoModal.jsx # Mantenimiento auxiliar de tipos de préstamo
│       └── views/
│           ├── DashboardView.jsx        # Métricas, KPIs y accesos directos
│           ├── ClientesView.jsx         # Módulo 1: Formulario por pestañas y garantes
│           ├── AperturaPrestamosView.jsx# Módulo 2: Apertura y tabla virtual
│           ├── ReciboIngresosView.jsx   # Módulo 3: Cobro y desglose en cascada
│           └── RenovacionView.jsx       # Módulo 4: Renovación multi-préstamo
├── package.json
├── vite.config.js
└── README.md
```

---

## 4. Puesta en Marcha (Instalación y Ejecución)

### Requisitos Previos
- Node.js versión 20 o superior instalada.
- PostgreSQL 18 o compatible, con una cuenta autorizada para crear bases de datos.
- Navegador moderno (Chrome, Edge, Firefox).

### Pasos de Ejecución
1. **Instalar Dependencias:**
   ```powershell
   npm install
   ```

2. **Configurar PostgreSQL en `.env.local` (este archivo no se versiona):**
   ```env
   PGHOST=localhost
   PGPORT=5432
   PGUSER=postgres
   PGPASSWORD=su_contraseña_local
   PGDATABASE=sistema_gestion_prestamos
   PGSSLMODE=disable
   ```

3. **Crear la base PostgreSQL y cargar los datos de prueba:**
   ```powershell
   npm run db:setup
   npm run seed
   ```

4. **Compilar el Frontend (Producción):**
   ```powershell
   npm run build
   ```

5. **Iniciar la Aplicación:**
   ```powershell
   npm start
   ```
   *La aplicación estará accesible en: [http://localhost:3001](http://localhost:3001)*

6. **Modo Desarrollo (Opcional):**
   - En una terminal: `npm run dev:server` (Backend con recarga automática en puerto 3001).
   - En otra terminal: `npm run dev:client` (Vite dev server en puerto 5173).

---

## 5. Descripción Detallada de los Módulos

### Módulo 1: Registro de Clientes y Garantes
- **Validación de Documentos:** Detección de formato para Cédula (`000-0000000-0`), RNC (`9 dígitos`) y Pasaporte.
- **Búsqueda del Garante por Documento:**
  - Al digitar el documento del garante, valida que no sea el mismo del cliente.
  - Si ya existe en el sistema, autocompleta sus datos en modo lectura.
  - Si no existe, permite ingresarlo manualmente y se registra automáticamente como entidad en la tabla `clientes`.
- **Búsqueda Inversa:**
  - Al digitar el documento del cliente en el formulario, si este ya existía como garante de otra persona, precarga sus datos para evitar doble digitación.
- **Estructura Completa:**
  - Teléfonos dinámicos con tipo (`celular`, `casa`, `trabajo`) y selector de teléfono principal.
  - Datos laborales (empresa, cargo, tiempo, sueldo e ingresos).
  - 3 Referencias personales obligatorias con nombre y teléfono.
  - Familiares (cercano y no convive).
- **Convención de Modificar:** Botón **"Buscar / Modificar"** que abre el modal de consulta con doble clic sobre la fila.

### Módulo Auxiliar: Tipos de Préstamo
- Mantenimiento completo (Personal, Vehículo, Comercial, Hipotecario, Consolidación).
- Accesible desde el menú superior y también **creable in-situ desde la ventana de apertura de préstamos** con el botón `+ Nuevo Tipo`.

### Módulo 2: Apertura de Préstamos
- **Selección de Cliente:** Mediante modal de consulta, mostrando crédito límite, deuda activa y crédito disponible.
- **Tipos de Plazo Soportados:**
  - Diario (con selector para incluir o excluir sábados y domingos; los días excluidos se saltan automáticamente).
  - Interdiario (cada 2 días).
  - Semanal (cada 7 días).
  - Intersemanal (cada 14 días).
  - Quincenal (cada 15 días).
  - Mensual (cada 30 días o mensual natural).
  - Trimestral (90 días).
  - Semestral (180 días).
  - Anual (360 días).
- **Tipos de Amortización Implementados:**
  - **Saldo Absoluto:** Capital e interés constantes en cada cuota:
    $$\text{Capital} = \frac{M}{n}, \quad \text{Interés} = M \times i$$
  - **Saldo Insoluto (Francés):** Cuota pura constante, interés sobre capital pendiente:
    $$\text{Cuota} = \frac{M \times i}{1 - (1 + i)^{-n}}, \quad \text{Interés}_k = \text{Balance}_{k-1} \times i, \quad \text{Capital}_k = \text{Cuota} - \text{Interés}_k$$
  - **Saldo Fijo:** Capital constante $M / n$, interés sobre saldo. Solo se genera la primera cuota en la apertura; las siguientes cuotas se generan automáticamente al saldarse la anterior.
- **Ajuste de Redondeo:** En la última cuota se ajusta el capital para que el balance final quede exactamente en `RD$ 0.00`.
- **Gasto de Cierre:** Checkbox para financiar el gasto en las cuotas (se reparte en partes iguales) o descontarlo del desembolso (`Desembolso = Monto - Gasto de Cierre`).
- **Validación de Crédito Disponible:** No permite aperturar un préstamo cuyo monto supere el crédito disponible del cliente.

### Módulo 3: Recibo de Ingresos (Cobranza)
- **Selección de Préstamo:** Modal de consulta con búsqueda por cliente, documento o número de préstamo.
- **Opciones de Consulta:** Pestañas con estado de cuotas (`Pendiente`, `Parcial`, `Pagada`, `Vencida`), mora calculada y balance.
- **Tres Tipos de Pago:**
  1. **Pago Normal:** Cascada de reducción dentro de cada cuota más antigua pendiente:
     $$\text{Seguro} \longrightarrow \text{Mora} \longrightarrow \text{Interés} \longrightarrow \text{Capital}$$
  2. **Abono a Capital:** Reduce directamente el capital pendiente ($C' = C - A$). Recalcula las cuotas futuras no vencidas permitiendo elegir entre:
     - *Reducir valor de la cuota* (mantiene el plazo $n'$).
     - *Reducir plazo* (mantiene el valor de la cuota y reduce la cantidad de pagos).
     - *Validaciones:* No puede superar el capital pendiente y no se permite si hay mora sin saldar.
  3. **Gestión de Mora:** El monto cobrado afecta únicamente la mora acumulada por atraso.
- **Progreso Automático de Saldo Fijo:** Al pagar por completo una cuota de saldo fijo, el sistema genera de inmediato la siguiente cuota con la fecha calculada.
- **Impresión y Envío:**
  - Selector entre **Ticket POS 80mm** (térmico) y **Documento A4** (formal con firmas).
  - Botón de **Imprimir** nativo optimizado con estilos `@media print`.
  - Compartir por **WhatsApp** con plantilla de texto formateada con emojis.
  - **Web Share API** para compartir en dispositivos móviles o copiar al portapapeles.
  - Diálogo de **Envío por Correo Electrónico**.

### Módulo 4: Renovación de Préstamos
- **Selección de Cliente Obligatoria:** Muestra todos los préstamos activos del cliente.
- **Selección Múltiple:** Permite seleccionar de 1 hasta 3 préstamos para renovar.
- **Tres Bases de Saldo Seleccionables por Préstamo:**
  1. *Capital Pendiente:* Solo el capital insoluto que falta por pagar.
  2. *Balance a la Fecha:* Capital, seguro, interés exigible y mora hasta el día de hoy, sin intereses futuros.
  3. *Balance General:* Todo lo pendiente, incluidos los intereses futuros proyectados.
- **Condonación y Descuento:** La diferencia entre el balance general y la base elegida se registra como descuento o condonación.
- **Parámetros del Nuevo Préstamo:**
  - Validación de regla de negocio: $\text{Monto Nuevo} \ge \sum \text{Saldos Cancelados}$.
  - Cálculo del Desembolso Final Neto:
    $$\text{Desembolso Final} = \text{Desembolso Nuevo} - \sum \text{Saldos Cancelados}$$
- **Transacción Atómica Única:** En una sola transacción de base de datos se generan los recibos que saldan los préstamos anteriores, se marcan como `Renovado`, se inserta el nuevo préstamo con sus cuotas y se crea el registro de renovación.

---

## 6. Datos de Prueba Precargados (Seed Data)
El comando `npm run seed` inicializa la base de datos con:
- **12 Clientes Registrados:** Con garantes cruzados, teléfonos, referencias y empleos dominicanos reales.
- **9 Tipos de Plazo:** Diario, Interdiario, Semanal, Intersemanal, Quincenal, Mensual, Trimestral, Semestral y Anual.
- **5 Tipos de Préstamo:** Personal, Vehículo, Comercial, Hipotecario y Consolidación.
- **3 Tipos de Amortización:** Saldo Absoluto, Saldo Insoluto y Saldo Fijo.
- **8 Préstamos Semilla en Distintos Estados:**
  1. `#PREST-2026-0001` (Cliente Juan Pérez): Saldo Insoluto, Mensual, Activo con 2 cuotas pagadas normalmente.
  2. `#PREST-2026-0002` (Cliente María Gómez): Saldo Absoluto, Quincenal, Vencido con mora acumulada.
  3. `#PREST-2026-0003` (Cliente Carlos Rodríguez): Saldo Fijo, Semanal, Cuota 1 pagada y Cuota 2 autogenerada por el motor.
  4. `#PREST-2026-0004` (Cliente Ferretería El Progreso): Comercial, Mensual, con Abono Extraordinario a Capital aplicado.
  5. `#PREST-2026-0005` (Cliente David Smith): Saldo Absoluto, Totalmente SALDADO (todas las cuotas cubiertas).
  6. `#PREST-2026-0006` (Cliente Rosa Vargas): Diario con sábados y domingos excluidos.
  7. `#PREST-2026-0007` (Cliente Pedro Almonte): Trimestral, Saldo Insoluto.
  8. `#PREST-2026-0008` (Cliente Yomaira Bautista): Quincenal, Saldo Absoluto.

---

## 7. Consejos para la Defensa y Presentación del Proyecto

1. **Demostración de Transacciones Atómicas:** Explicar cómo el método `runInTransaction` en `src/server/db/database.js` garantiza que si ocurre cualquier error durante la apertura, cobro o renovación, no queden datos huérfanos gracias al `ROLLBACK`.
2. **Explicación del Motor de Amortizaciones:** Mostrar `src/server/utils/calculations.js` y explicar la conversión de tasa mensual $i = \text{tasa} \times (\text{días} / 30)$ y las tres fórmulas de amortización.
3. **Búsqueda Cruzada de Garantes:** Demostrar cómo ingresar una cédula existente como garante inhabilita la edición redundante y cómo la búsqueda inversa precarga los datos del cliente si antes fue fiador.
4. **Comprobantes Imprimibles:** Abrir el modal de recibo en el Módulo 3, alternar entre el formato POS 80mm térmico y la hoja membretada formal A4, y mostrar la opción de WhatsApp.

## 8. Verificación de calidad y seguridad

Antes de entregar o desplegar el sistema, ejecute:

```bash
npm run check
```

Este comando realiza el análisis estático, ejecuta la suite funcional completa y genera el build de producción. Las migraciones SQL versionadas se aplican automáticamente al iniciar el servidor y quedan registradas en `schema_migrations`.

Medidas activas de endurecimiento:

- cabeceras HTTP seguras con Helmet y política CSP;
- límite de intentos en el inicio de sesión;
- control de acceso por rol en las rutas operativas;
- sesiones invalidadas al cambiar credenciales o desactivar usuarios;
- idempotencia en recibos mediante `Idempotency-Key`;
- bloqueos transaccionales para préstamos, cobros y renovaciones concurrentes;
- restricciones financieras y campos de auditoría en PostgreSQL;
- reinicio de datos deshabilitado de forma predeterminada.

En producción, configure `CORS_ORIGINS` con los orígenes exactos del frontend, separados por coma (por ejemplo, `https://sgp.ejemplo.com`). Si se sirve el frontend desde el mismo origen del servidor, no hace falta agregarlo. No use comodines para habilitar credenciales.

Para habilitar excepcionalmente el reinicio desde la API en un entorno local, use `ALLOW_DATABASE_RESET=true`. Esta opción nunca funciona con `NODE_ENV=production` y requiere la confirmación exacta `REINICIAR BASE DE DATOS` en el cuerpo de la solicitud.

Una base nueva en desarrollo se carga con datos de demostración; sus credenciales de prueba no son para producción. Una base nueva en producción se inicializa solo con catálogos y un administrador protegido. Configure `SGP_BOOTSTRAP_ADMIN_PASSWORD` (mínimo 10 caracteres, con mayúscula, minúscula y número); opcionalmente defina `SGP_BOOTSTRAP_ADMIN_USER`, `SGP_BOOTSTRAP_ADMIN_NAME` y `SGP_BOOTSTRAP_ADMIN_EMAIL`. Si detecta las claves de demostración en una base ya existente, exige la clave de arranque para rotar la del administrador y desactiva las cuentas de prueba que aún conserven su clave. En producción, `initDatabase(true)` también se rechaza.
