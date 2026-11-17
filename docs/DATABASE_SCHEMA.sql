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
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP
);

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
-- ==============================================================
-- DATOS SEMILLA (SEED DATA) PARA EL SISTEMA DE GESTIÓN DE PRÉSTAMOS
-- Incluye: Catálogos, 12 Clientes (con garantes cruzados),
-- 9 Tipos de Plazo, 5 Tipos de Préstamo, 3 Tipos de Amortización,
-- y Préstamos de prueba con cuotas y recibos en distintos estados.
-- ==============================================================

-- 0. USUARIOS DEL SISTEMA (ROLES: Administrador, Oficial, Cajero)
-- Contraseñas por defecto:
-- admin   -> admin123
-- oficial -> oficial123
-- cajero  -> cajero123
INSERT INTO usuarios (id, nombre, usuario, correo, password_hash, salt, rol, estado) VALUES
(1, 'Administrador General', 'admin', 'admin@prestamos.com', '668a5ceb833626a8df4ac5da1db919bcf31329246aa4555be8bfe0a7e3d97d264e575c772d371433d26ddaa58884df33606795e216e8fb5e9e6643649ed266fe', '227908b1820f0214217591188cbf5c13', 'Administrador', 'Activo'),
(2, 'Laura Méndez (Oficial)', 'oficial', 'oficial@prestamos.com', '7bbffcaf2adbe0294ccf5ba8e98622ca0bbfa96433a7b6ab0d407b0c285a79d79a93d5e6c3a8b9c59630b95ce4b24df7ab5f09f650d199cc45dcf9ef86bb2839', '0bc5537d25575c291d96fc7948ab99dd', 'Oficial', 'Activo'),
(3, 'Carlos Santana (Cajero)', 'cajero', 'cajero@prestamos.com', 'cb8dc5c5c2828ce6c417bfb40b2ac6c5b5e99a21e7fd420d38f006a18fdf1653915349455f3afe96ad13220cfdd130e7eae54f8f6e41c04ab36ecd1848d0c05b', '7f60fa23831132493a364e857a498326', 'Cajero', 'Activo');

-- 1. TIPOS DE DOCUMENTO
INSERT INTO tipos_documento (id, nombre, mascara, longitud, estado) VALUES
(1, 'Cédula', '###-#######-#', 11, 'Activo'),
(2, 'RNC', '#-##-#####-#', 9, 'Activo'),
(3, 'Pasaporte', 'AAAAAAAAA', 9, 'Activo');

-- 2. NACIONALIDADES
INSERT INTO nacionalidades (id, nombre) VALUES
(1, 'Dominicana'),
(2, 'Española'),
(3, 'Estadounidense'),
(4, 'Venezolana'),
(5, 'Colombiana');

-- 3. TIPOS DE PRÉSTAMO (Módulo Auxiliar)
INSERT INTO tipos_prestamo (id, nombre, descripcion, estado) VALUES
(1, 'Personal', 'Préstamo para consumo y gastos personales sin garantía prendaria.', 'Activo'),
(2, 'Vehículo', 'Financiamiento vehicular para adquisición de automóviles.', 'Activo'),
(3, 'Comercial', 'Capital de trabajo para pequeños y medianos comercios.', 'Activo'),
(4, 'Hipotecario', 'Adquisición o remodelación de bienes inmuebles.', 'Activo'),
(5, 'Consolidación', 'Consolidación y unificación de múltiples deudas.', 'Activo');

-- 4. TIPOS DE PLAZO
INSERT INTO tipos_plazo (id, nombre, codigo, dias, estado) VALUES
(1, 'Diario', 'diario', 1, 'Activo'),
(2, 'Interdiario', 'interdiario', 2, 'Activo'),
(3, 'Semanal', 'semanal', 7, 'Activo'),
(4, 'Intersemanal (14 días)', 'intersemanal', 14, 'Activo'),
(5, 'Quincenal', 'quincenal', 15, 'Activo'),
(6, 'Mensual', 'mensual', 30, 'Activo'),
(7, 'Trimestral', 'trimestral', 90, 'Activo'),
(8, 'Semestral', 'semestral', 180, 'Activo'),
(9, 'Anual', 'anual', 360, 'Activo');

-- 5. TIPOS DE AMORTIZACIÓN
INSERT INTO tipos_amortizacion (id, nombre, codigo, descripcion) VALUES
(1, 'Saldo Absoluto', 'absoluto', 'Capital e interés fijos/iguales en todas las cuotas.'),
(2, 'Saldo Insoluto', 'insoluto', 'Cuota constante, capital creciente e interés decreciente sobre saldo pendiente.'),
(3, 'Saldo Fijo', 'fijo', 'Solo genera una cuota a la vez; la siguiente cuota se genera al saldar la anterior.');

-- 6. CLIENTES Y GARANTES (12 CLIENTES)
INSERT INTO clientes (id, tipo_documento_id, numero_documento, nombres, apellidos, nacionalidad_id, fecha_nacimiento, estado_civil, correo, direccion, referencia_direccion, limite_credito, clasificacion, id_garante, estado) VALUES
(1, 1, '001-1234567-1', 'Juan Alberto', 'Pérez Rosario', 1, '1985-04-12', 'Casado', 'juan.perez@example.com', 'Av. 27 de Febrero #102, Ensanche Miraflores, Santo Domingo', 'Frente a la farmacia Carol', 250000.0, 'Excelente', NULL, 'Activo'),
(2, 1, '001-9876543-2', 'María Elena', 'Gómez Santos', 1, '1990-08-25', 'Soltera', 'maria.gomez@example.com', 'Calle El Sol #45, Los Pepines, Santiago', 'Próximo al Monumento', 180000.0, 'Bueno', 1, 'Activo'),
(3, 1, '002-3456789-3', 'Carlos Manuel', 'Rodríguez Peña', 1, '1982-11-03', 'Casado', 'carlos.rodriguez@example.com', 'Calle Duarte #12, Baní, Peravia', 'Al lado del Colmado San Juan', 150000.0, 'Bueno', 1, 'Activo'),
(4, 2, '1-01-87654-2', 'Ferretería El Progreso SRL', 'Representada por Luis Báez', 1, '1978-02-15', 'Casado', 'admin@ferreteriaelprogreso.do', 'Av. San Vicente de Paúl #88, SDE', 'Casi esquina Carretera Mella', 500000.0, 'Excelente', 2, 'Activo'),
(5, 1, '001-5551234-4', 'Ana Luisa', 'Mendoza Castillo', 1, '1993-06-18', 'Soltera', 'ana.mendoza@example.com', 'Calle Las Damas #15, Ciudad Colonial', 'Cerca del Alcázar de Colón', 120000.0, 'Regular', 3, 'Activo'),
(6, 3, 'RD7890123', 'David Michael', 'Smith Johnson', 3, '1980-09-30', 'Casado', 'david.smith@example.com', 'Calle Principal #4, Las Terrenas, Samaná', 'Residencial Palmeras Apto 3B', 300000.0, 'Excelente', 2, 'Activo'),
(7, 1, '031-7654321-5', 'Rosa Margarita', 'Vargas Lora', 1, '1988-12-05', 'Casada', 'rosa.vargas@example.com', 'Av. Hermanas Mirabal #200, Villa Mella, SDN', 'Frente a la parada del Metro', 90000.0, 'Bueno', 5, 'Activo'),
(8, 1, '001-4448888-6', 'Pedro José', 'Almonte Tejada', 1, '1995-01-20', 'Soltero', 'pedro.almonte@example.com', 'Calle Restauración #77, La Vega', 'Detrás de la Catedral', 100000.0, 'Regular', 1, 'Activo'),
(9, 1, '402-9991111-7', 'Yomaira', 'Bautista Reyes', 1, '1992-07-14', 'Unión Libre', 'yomaira.bautista@example.com', 'Calle Hostos #33, San Cristóbal', 'Frente al parque central', 140000.0, 'Bueno', 7, 'Activo'),
(10, 1, '001-7772222-8', 'Manuel Emilio', 'Guzmán Santana', 1, '1987-03-22', 'Casado', 'manuel.guzman@example.com', 'Av. Charles Sumner #50, Los Prados, DN', 'Torre Ejecutiva 4to piso', 350000.0, 'Excelente', 3, 'Activo'),
(11, 2, '1-32-44556-9', 'Inversiones Cibao SRL', 'Representada por Laura Cruz', 1, '1984-10-10', 'Casada', 'contacto@inversionescibao.com', 'Av. Bartolomé Colón #15, Santiago', 'Edificio Empresarial', 600000.0, 'Excelente', 10, 'Activo'),
(12, 1, '001-3337777-9', 'Francisco', 'Torres Morales', 1, '1975-05-08', 'Divorciado', 'francisco.torres@example.com', 'Calle 5ta #19, Los Mina, SDE', 'Frente a la escuela primaria', 110000.0, 'Regular', 2, 'Activo');

-- Actualizar asignaciones en clientes_garantes
INSERT INTO clientes_garantes (cliente_id, garante_id) VALUES
(2, 1),
(3, 1),
(4, 2),
(5, 3),
(6, 2),
(7, 5),
(8, 1),
(9, 7),
(10, 3),
(11, 10),
(12, 2);

-- 7. TELÉFONOS
INSERT INTO clientes_telefonos (cliente_id, tipo, numero, principal) VALUES
(1, 'celular', '809-555-0101', 1), (1, 'trabajo', '809-555-0102', 0),
(2, 'celular', '809-555-0201', 1), (2, 'casa', '809-555-0202', 0),
(3, 'celular', '829-555-0301', 1),
(4, 'trabajo', '809-555-0401', 1), (4, 'celular', '849-555-0402', 0),
(5, 'celular', '809-555-0501', 1),
(6, 'celular', '829-555-0601', 1),
(7, 'celular', '809-555-0701', 1), (7, 'casa', '809-555-0702', 0),
(8, 'celular', '849-555-0801', 1),
(9, 'celular', '809-555-0901', 1),
(10, 'celular', '829-555-1001', 1), (10, 'trabajo', '809-555-1002', 0),
(11, 'trabajo', '809-555-1101', 1),
(12, 'celular', '809-555-1201', 1);

-- 8. DATOS LABORALES
INSERT INTO clientes_laborales (cliente_id, empresa, cargo_ocupacion, tiempo_laborando, sueldo, telefono_empresa, direccion_empresa) VALUES
(1, 'Banco de Reservas', 'Gerente de Sucursal', '6 años', 95000.0, '809-960-0000', 'Av. Winston Churchill #100, DN'),
(2, 'Claro Dominicana', 'Especialista en Marketing', '4 años', 65000.0, '809-220-0000', 'Av. John F. Kennedy #50, DN'),
(3, 'Nestlé Dominicana', 'Supervisor de Logística', '5 años', 55000.0, '809-508-0000', 'Zona Industrial de Herrera'),
(4, 'Ferretería El Progreso SRL', 'Director General', '12 años', 180000.0, '809-555-0401', 'Av. San Vicente de Paúl #88, SDE'),
(5, 'Ministerio de Educación', 'Docente Técnico', '3 años', 48000.0, '809-688-9700', 'Av. Máximo Gómez #23, DN'),
(6, 'Caribe Hospitality Corp', 'Gerente Hotelero', '8 años', 140000.0, '809-240-5000', 'Las Terrenas, Samaná'),
(7, 'ARS Humano', 'Representante de Servicio', '2 años', 38000.0, '809-476-3535', 'Av. Lope de Vega #32, DN'),
(8, 'Distribuidora Corripio', 'Ejecutivo de Ventas', '1 año y medio', 42000.0, '809-567-8900', 'Av. San Martín #120, DN'),
(9, 'Industrias Banilejas (INDUBAN)', 'Analista Contable', '4 años', 50000.0, '809-535-2141', 'Av. Independencia #400, DN'),
(10, 'Grupo Ramos', 'Subgerente de Operaciones', '7 años', 115000.0, '809-472-4444', 'Av. Luperón #12, DN'),
(11, 'Inversiones Cibao SRL', 'Directora Financiera', '9 años', 210000.0, '809-555-1101', 'Av. Bartolomé Colón #15, Santiago'),
(12, 'Talleres Unidos', 'Mecánico Industrial', '10 años', 45000.0, '809-591-2300', 'Carretera Mella km 8, SDE');

-- 9. FAMILIARES
INSERT INTO clientes_familiares (cliente_id, tipo, nombre, parentesco, telefono, direccion) VALUES
(1, 'cercano', 'Laura Patricia Guzmán', 'Esposa', '809-555-0199', 'Av. 27 de Febrero #102, DN'),
(1, 'no convive', 'Roberto Pérez', 'Hermano', '809-555-0198', 'Calle México #14, San Pedro de Macorís'),
(2, 'cercano', 'Esteban Gómez', 'Padre', '809-555-0299', 'Calle El Sol #45, Santiago'),
(2, 'no convive', 'Patricia Gómez', 'Hermana', '809-555-0298', 'Av. Estrella Sadhalá #12, Santiago'),
(3, 'cercano', 'Sandra Peña de Rodríguez', 'Esposa', '829-555-0399', 'Calle Duarte #12, Baní'),
(3, 'no convive', 'Julio Rodríguez', 'Padre', '829-555-0398', 'Calle Sánchez #5, Azua');

-- 10. TRES REFERENCIAS PERSONALES OBLIGATORIAS POR CLIENTE
INSERT INTO clientes_referencias (cliente_id, nombre, telefono) VALUES
(1, 'Ing. Marcos Taveras', '809-555-9001'),
(1, 'Lic. Claudia Santana', '809-555-9002'),
(1, 'Dr. Fernando Ortiz', '809-555-9003'),
(2, 'Miguel Ángel Cáceres', '809-555-9011'),
(2, 'Carolina Henríquez', '809-555-9012'),
(2, 'Roberto Méndez', '809-555-9013'),
(3, 'Ramón Emilio Díaz', '829-555-9021'),
(3, 'Sonia Altagracia Cruz', '829-555-9022'),
(3, 'José Manuel Pimentel', '829-555-9023'),
(4, 'Ing. Federico Sterling', '809-555-9031'),
(4, 'Lic. Andrés Valenzuela', '809-555-9032'),
(4, 'Dra. Miriam Betances', '809-555-9033'),
(5, 'Carmen Julia Rosario', '809-555-9041'),
(5, 'Eduardo Cuevas', '809-555-9042'),
(5, 'Altagracia Soto', '809-555-9043'),
(6, 'Robert Vance', '829-555-9051'),
(6, 'Elena Morales', '829-555-9052'),
(6, 'Patrick Dupont', '829-555-9053'),
(7, 'Mercedes Paulino', '809-555-9061'),
(7, 'Dionisio Ferreira', '809-555-9062'),
(7, 'Wanda Severino', '809-555-9063'),
(8, 'Cristian Ventura', '849-555-9071'),
(8, 'Yamilka De la Rosa', '849-555-9072'),
(8, 'Nelson Encarnación', '849-555-9073'),
(9, 'Félix Antonio Gil', '809-555-9081'),
(9, 'Yudelka Ceballos', '809-555-9082'),
(9, 'Kelvin Coronado', '809-555-9083'),
(10, 'Lic. Osvaldo Pichardo', '829-555-9091'),
(10, 'Ing. Gina Moreta', '829-555-9092'),
(10, 'Arq. Guillermo Bello', '829-555-9093'),
(11, 'Dr. Joaquín Balaguer Jr.', '809-555-9101'),
(11, 'Lic. Vilma Espinal', '809-555-9102'),
(11, 'Ing. Celso Marranzini', '809-555-9103'),
(12, 'Héctor Bienvenido Ruiz', '809-555-9111'),
(12, 'Gladys Martínez', '809-555-9112'),
(12, 'Wilkin de León', '809-555-9113');
