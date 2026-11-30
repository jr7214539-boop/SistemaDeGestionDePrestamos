-- ==============================================================
-- PROYECTO: SISTEMA DE GESTIÓN DE PRÉSTAMOS PERSONALES
-- ASIGNATURA: DESARROLLO WEB
-- AUTOR: SISTEMA DE GESTIÓN DE PRÉSTAMOS
-- ==============================================================

PRAGMA foreign_keys = ON;

-- --------------------------------------------------------------
-- 0. SEGURIDAD, AUTENTICACIÓN Y ROLES (RBAC)
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    usuario TEXT NOT NULL UNIQUE,
    correo TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    rol TEXT NOT NULL CHECK(rol IN ('Administrador', 'Oficial', 'Cajero')),
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Inactivo')),
    ultimo_login TEXT,
    foto TEXT,
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sesiones_auth (
    token_hash TEXT PRIMARY KEY,
    usuario_id INTEGER NOT NULL,
    expira_en INTEGER NOT NULL,
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sesiones_auth_usuario ON sesiones_auth(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_auth_expiracion ON sesiones_auth(expira_en);

-- --------------------------------------------------------------
-- 1. TABLAS AUXILIARES Y CATÁLOGOS BASE
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tipos_documento (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    mascara TEXT,
    longitud INTEGER,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Inactivo'))
);

CREATE TABLE IF NOT EXISTS nacionalidades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS tipos_prestamo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    descripcion TEXT,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Inactivo')),
    usuario_creacion TEXT DEFAULT 'admin',
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tipos_plazo (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    codigo TEXT NOT NULL UNIQUE,
    dias INTEGER NOT NULL,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Inactivo'))
);

CREATE TABLE IF NOT EXISTS tipos_amortizacion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL UNIQUE,
    codigo TEXT NOT NULL UNIQUE,
    descripcion TEXT
);

-- --------------------------------------------------------------
-- 2. MÓDULO 1: CLIENTES, GARANTES Y DETALLES
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo_documento_id INTEGER NOT NULL,
    numero_documento TEXT NOT NULL UNIQUE,
    nombres TEXT NOT NULL,
    apellidos TEXT NOT NULL,
    nacionalidad_id INTEGER NOT NULL,
    fecha_nacimiento TEXT NOT NULL,
    estado_civil TEXT NOT NULL,
    correo TEXT,
    direccion TEXT NOT NULL,
    referencia_direccion TEXT,
    limite_credito REAL DEFAULT 0,
    clasificacion TEXT DEFAULT 'B' CHECK(clasificacion IN ('A', 'B', 'C', 'Excelente', 'Bueno', 'Regular')),
    id_garante INTEGER,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Inactivo')),
    usuario_creacion TEXT DEFAULT 'admin',
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tipo_documento_id) REFERENCES tipos_documento(id),
    FOREIGN KEY (nacionalidad_id) REFERENCES nacionalidades(id),
    FOREIGN KEY (id_garante) REFERENCES clientes(id)
);

CREATE TABLE IF NOT EXISTS clientes_telefonos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK(tipo IN ('celular', 'casa', 'trabajo')),
    numero TEXT NOT NULL,
    principal INTEGER DEFAULT 0 CHECK(principal IN (0, 1)),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clientes_garantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    garante_id INTEGER NOT NULL,
    fecha_asignacion TEXT DEFAULT CURRENT_TIMESTAMP,
    CHECK (cliente_id != garante_id),
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE,
    FOREIGN KEY (garante_id) REFERENCES clientes(id)
);

CREATE TABLE IF NOT EXISTS clientes_familiares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    tipo TEXT NOT NULL CHECK(tipo IN ('cercano', 'no convive')),
    nombre TEXT NOT NULL,
    parentesco TEXT NOT NULL,
    telefono TEXT NOT NULL,
    direccion TEXT,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clientes_laborales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    empresa TEXT NOT NULL,
    cargo_ocupacion TEXT NOT NULL,
    tiempo_laborando TEXT NOT NULL,
    sueldo REAL NOT NULL,
    telefono_empresa TEXT,
    direccion_empresa TEXT,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clientes_referencias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    nombre TEXT NOT NULL,
    telefono TEXT NOT NULL,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

-- --------------------------------------------------------------
-- 3. MÓDULO 2: APERTURA DE PRÉSTAMOS Y CUOTAS
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS prestamos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero TEXT NOT NULL UNIQUE,
    cliente_id INTEGER NOT NULL,
    tipo_prestamo_id INTEGER NOT NULL,
    monto REAL NOT NULL,
    plazo INTEGER NOT NULL,
    tasa REAL NOT NULL,
    tipo_plazo_id INTEGER NOT NULL,
    tipo_amortizacion_id INTEGER NOT NULL,
    incluye_sabado INTEGER DEFAULT 0 CHECK(incluye_sabado IN (0, 1)),
    incluye_domingo INTEGER DEFAULT 0 CHECK(incluye_domingo IN (0, 1)),
    tipo_mora TEXT NOT NULL CHECK(tipo_mora IN ('porcentaje', 'monto')),
    valor_mora REAL NOT NULL,
    seguro_tipo TEXT NOT NULL CHECK(seguro_tipo IN ('fijo', 'repartido')),
    seguro_monto REAL NOT NULL,
    gasto_cierre REAL NOT NULL,
    gasto_cierre_financiado INTEGER DEFAULT 0 CHECK(gasto_cierre_financiado IN (0, 1)),
    desembolso REAL NOT NULL,
    fecha_apertura TEXT NOT NULL,
    fecha_primer_pago TEXT NOT NULL,
    capital_pendiente REAL NOT NULL,
    balance_total REAL NOT NULL,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Saldado', 'Renovado', 'Inactivo')),
    usuario_creacion TEXT DEFAULT 'admin',
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (tipo_prestamo_id) REFERENCES tipos_prestamo(id),
    FOREIGN KEY (tipo_plazo_id) REFERENCES tipos_plazo(id),
    FOREIGN KEY (tipo_amortizacion_id) REFERENCES tipos_amortizacion(id)
);

CREATE TABLE IF NOT EXISTS prestamos_cuotas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prestamo_id INTEGER NOT NULL,
    numero_cuota INTEGER NOT NULL,
    fecha_pago TEXT NOT NULL,
    capital REAL NOT NULL,
    interes REAL NOT NULL,
    seguro REAL NOT NULL,
    gasto_cierre REAL DEFAULT 0,
    mora_acumulada REAL DEFAULT 0,
    valor_cuota REAL NOT NULL,
    capital_pagado REAL DEFAULT 0,
    interes_pagado REAL DEFAULT 0,
    seguro_pagado REAL DEFAULT 0,
    gasto_cierre_pagado REAL DEFAULT 0,
    mora_pagada REAL DEFAULT 0,
    balance REAL NOT NULL,
    estado TEXT DEFAULT 'Pendiente' CHECK(estado IN ('Pendiente', 'Parcial', 'Pagada', 'Vencida')),
    FOREIGN KEY (prestamo_id) REFERENCES prestamos(id) ON DELETE CASCADE
);

-- --------------------------------------------------------------
-- 4. MÓDULO 3: RECIBOS DE INGRESO
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS recibos_ingreso (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    numero TEXT NOT NULL UNIQUE,
    prestamo_id INTEGER NOT NULL,
    fecha TEXT DEFAULT CURRENT_TIMESTAMP,
    tipo_pago TEXT NOT NULL CHECK(tipo_pago IN ('normal', 'abono_capital', 'solo_mora')),
    monto_recibido REAL NOT NULL,
    total_mora REAL DEFAULT 0,
    total_interes REAL DEFAULT 0,
    total_seguro REAL DEFAULT 0,
    total_gasto_cierre REAL DEFAULT 0,
    total_capital REAL DEFAULT 0,
    balance_anterior REAL NOT NULL,
    balance_posterior REAL NOT NULL,
    formato_impreso TEXT DEFAULT 'POS80' CHECK(formato_impreso IN ('POS80', 'A4')),
    metodo_pago TEXT DEFAULT 'Efectivo',
    detalles_pago TEXT,
    estado TEXT DEFAULT 'Activo' CHECK(estado IN ('Activo', 'Anulado')),
    usuario_creacion TEXT DEFAULT 'admin',
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prestamo_id) REFERENCES prestamos(id)
);

CREATE TABLE IF NOT EXISTS recibos_ingreso_detalle (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recibo_id INTEGER NOT NULL,
    cuota_id INTEGER NOT NULL,
    mora_aplicada REAL DEFAULT 0,
    interes_aplicado REAL DEFAULT 0,
    seguro_aplicado REAL DEFAULT 0,
    gasto_cierre_aplicado REAL DEFAULT 0,
    capital_aplicado REAL DEFAULT 0,
    FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id) ON DELETE CASCADE,
    FOREIGN KEY (cuota_id) REFERENCES prestamos_cuotas(id)
);

-- --------------------------------------------------------------
-- 5. MÓDULO 4: RENOVACIONES
-- --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS renovaciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    prestamo_nuevo_id INTEGER NOT NULL,
    fecha TEXT DEFAULT CURRENT_TIMESTAMP,
    total_saldo_cancelado REAL NOT NULL,
    desembolso_final REAL NOT NULL,
    usuario_creacion TEXT DEFAULT 'admin',
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    FOREIGN KEY (prestamo_nuevo_id) REFERENCES prestamos(id)
);

CREATE TABLE IF NOT EXISTS renovaciones_detalle (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    renovacion_id INTEGER NOT NULL,
    prestamo_anterior_id INTEGER NOT NULL,
    base_saldo TEXT NOT NULL CHECK(base_saldo IN ('capital_pendiente', 'balance_fecha', 'balance_general')),
    monto_cancelado REAL NOT NULL,
    descuento REAL DEFAULT 0,
    recibo_id INTEGER,
    FOREIGN KEY (renovacion_id) REFERENCES renovaciones(id) ON DELETE CASCADE,
    FOREIGN KEY (prestamo_anterior_id) REFERENCES prestamos(id),
    FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id)
);

-- --------------------------------------------------------------
-- ÍNDICES PARA ALTO RENDIMIENTO
-- --------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_clientes_documento ON clientes(numero_documento);
CREATE INDEX IF NOT EXISTS idx_prestamos_cliente ON prestamos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_prestamos_estado ON prestamos(estado);
CREATE INDEX IF NOT EXISTS idx_cuotas_prestamo ON prestamos_cuotas(prestamo_id);
CREATE INDEX IF NOT EXISTS idx_cuotas_estado ON prestamos_cuotas(estado);
CREATE INDEX IF NOT EXISTS idx_recibos_prestamo ON recibos_ingreso(prestamo_id);
CREATE INDEX IF NOT EXISTS idx_renovaciones_cliente ON renovaciones(cliente_id);
