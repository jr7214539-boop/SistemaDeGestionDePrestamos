-- =========================================================================
-- PROYECTO: SISTEMA DE GESTIÓN DE PRÉSTAMOS PERSONALES (SGP - NEXO CRÉDITO)
-- MOTOR: MICROSOFT SQL SERVER 2017 / 2019 / 2022+ / AZURE SQL
-- SCRIPT DDL Y DML COMPLETO (ESQUEMA RELACIONAL Y DATOS SEMILLA)
-- FECHA: 2026-11-22T13:59:19.537Z
-- =========================================================================

USE master;
GO

-- 1. CREACIÓN DE LA BASE DE DATOS
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'SistemaGestionPrestamos')
BEGIN
    CREATE DATABASE SistemaGestionPrestamos
    COLLATE Modern_Spanish_CI_AS;
    PRINT 'Base de datos SistemaGestionPrestamos creada exitosamente.';
END
GO

USE SistemaGestionPrestamos;
GO

-- 2. ELIMINACIÓN PREVIA DE TABLAS EN ORDEN DE DEPENDENCIAS (IDEMPOTENCIA)
IF OBJECT_ID('dbo.renovaciones_detalle', 'U') IS NOT NULL DROP TABLE dbo.renovaciones_detalle;
IF OBJECT_ID('dbo.renovaciones', 'U') IS NOT NULL DROP TABLE dbo.renovaciones;
IF OBJECT_ID('dbo.recibos_ingreso_detalle', 'U') IS NOT NULL DROP TABLE dbo.recibos_ingreso_detalle;
IF OBJECT_ID('dbo.recibos_ingreso', 'U') IS NOT NULL DROP TABLE dbo.recibos_ingreso;
IF OBJECT_ID('dbo.prestamos_cuotas', 'U') IS NOT NULL DROP TABLE dbo.prestamos_cuotas;
IF OBJECT_ID('dbo.prestamos', 'U') IS NOT NULL DROP TABLE dbo.prestamos;
IF OBJECT_ID('dbo.clientes_referencias', 'U') IS NOT NULL DROP TABLE dbo.clientes_referencias;
IF OBJECT_ID('dbo.clientes_laborales', 'U') IS NOT NULL DROP TABLE dbo.clientes_laborales;
IF OBJECT_ID('dbo.clientes_familiares', 'U') IS NOT NULL DROP TABLE dbo.clientes_familiares;
IF OBJECT_ID('dbo.clientes_garantes', 'U') IS NOT NULL DROP TABLE dbo.clientes_garantes;
IF OBJECT_ID('dbo.clientes_telefonos', 'U') IS NOT NULL DROP TABLE dbo.clientes_telefonos;
IF OBJECT_ID('dbo.clientes', 'U') IS NOT NULL DROP TABLE dbo.clientes;
IF OBJECT_ID('dbo.tipos_amortizacion', 'U') IS NOT NULL DROP TABLE dbo.tipos_amortizacion;
IF OBJECT_ID('dbo.tipos_plazo', 'U') IS NOT NULL DROP TABLE dbo.tipos_plazo;
IF OBJECT_ID('dbo.tipos_prestamo', 'U') IS NOT NULL DROP TABLE dbo.tipos_prestamo;
IF OBJECT_ID('dbo.nacionalidades', 'U') IS NOT NULL DROP TABLE dbo.nacionalidades;
IF OBJECT_ID('dbo.tipos_documento', 'U') IS NOT NULL DROP TABLE dbo.tipos_documento;
IF OBJECT_ID('dbo.usuarios', 'U') IS NOT NULL DROP TABLE dbo.usuarios;
GO

-- =========================================================================
-- 3. CREACIÓN DE TABLAS RELACIONALES, RESTRICCIONES Y LLAVES FORÁNEAS
-- =========================================================================

PRINT 'Creando tabla dbo.usuarios...';
CREATE TABLE dbo.usuarios (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(150) NOT NULL,
    [usuario] NVARCHAR(50) NOT NULL UNIQUE,
    [correo] NVARCHAR(100) NULL UNIQUE,
    [password_hash] NVARCHAR(256) NOT NULL,
    [salt] NVARCHAR(64) NOT NULL,
    [rol] NVARCHAR(20) NOT NULL CHECK (rol IN ('Administrador', 'Oficial', 'Cajero')),
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
    [ultimo_login] DATETIME NULL,
    [foto] NVARCHAR(MAX) NULL,
    [fecha_creacion] DATETIME DEFAULT GETDATE()
);
GO

PRINT 'Creando tabla dbo.tipos_documento...';
CREATE TABLE dbo.tipos_documento (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(50) NOT NULL UNIQUE,
    [mascara] NVARCHAR(50) NULL,
    [longitud] INT NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))
);
GO

PRINT 'Creando tabla dbo.nacionalidades...';
CREATE TABLE dbo.nacionalidades (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(80) NOT NULL UNIQUE
);
GO

PRINT 'Creando tabla dbo.tipos_prestamo...';
CREATE TABLE dbo.tipos_prestamo (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(80) NOT NULL UNIQUE,
    [descripcion] NVARCHAR(255) NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
    [usuario_creacion] NVARCHAR(50) DEFAULT 'admin',
    [fecha_creacion] DATETIME DEFAULT GETDATE()
);
GO

PRINT 'Creando tabla dbo.tipos_plazo...';
CREATE TABLE dbo.tipos_plazo (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(80) NOT NULL UNIQUE,
    [codigo] NVARCHAR(50) NOT NULL UNIQUE,
    [dias] INT NOT NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))
);
GO

PRINT 'Creando tabla dbo.tipos_amortizacion...';
CREATE TABLE dbo.tipos_amortizacion (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [nombre] NVARCHAR(80) NOT NULL UNIQUE,
    [codigo] NVARCHAR(50) NOT NULL UNIQUE,
    [descripcion] NVARCHAR(255) NULL
);
GO

PRINT 'Creando tabla dbo.clientes...';
CREATE TABLE dbo.clientes (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [tipo_documento_id] INT NOT NULL,
    [numero_documento] NVARCHAR(30) NOT NULL UNIQUE,
    [nombres] NVARCHAR(100) NOT NULL,
    [apellidos] NVARCHAR(100) NOT NULL,
    [nacionalidad_id] INT NOT NULL,
    [fecha_nacimiento] DATE NOT NULL,
    [estado_civil] NVARCHAR(30) NOT NULL,
    [correo] NVARCHAR(100) NULL,
    [direccion] NVARCHAR(255) NOT NULL,
    [referencia_direccion] NVARCHAR(255) NULL,
    [limite_credito] DECIMAL(18,2) DEFAULT 0,
    [clasificacion] NVARCHAR(20) DEFAULT 'B' CHECK (clasificacion IN ('A', 'B', 'C', 'Excelente', 'Bueno', 'Regular')),
    [id_garante] INT NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo')),
    [usuario_creacion] NVARCHAR(50) DEFAULT 'admin',
    [fecha_creacion] DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_clientes_tipo_doc FOREIGN KEY (tipo_documento_id) REFERENCES tipos_documento(id),
    CONSTRAINT FK_clientes_nacionalidad FOREIGN KEY (nacionalidad_id) REFERENCES nacionalidades(id),
    CONSTRAINT FK_clientes_garante FOREIGN KEY (id_garante) REFERENCES clientes(id)
);
GO

PRINT 'Creando tabla dbo.clientes_telefonos...';
CREATE TABLE dbo.clientes_telefonos (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [tipo] NVARCHAR(20) NOT NULL CHECK (tipo IN ('celular', 'casa', 'trabajo')),
    [numero] NVARCHAR(30) NOT NULL,
    [principal] TINYINT DEFAULT 0 CHECK (principal IN (0, 1)),
    CONSTRAINT FK_clientes_tel_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);
GO

PRINT 'Creando tabla dbo.clientes_garantes...';
CREATE TABLE dbo.clientes_garantes (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [garante_id] INT NOT NULL,
    [fecha_asignacion] DATETIME DEFAULT GETDATE(),
    CHECK (cliente_id != garante_id),
    CONSTRAINT FK_garantes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE,
    CONSTRAINT FK_garantes_garante FOREIGN KEY (garante_id) REFERENCES clientes(id)
);
GO

PRINT 'Creando tabla dbo.clientes_familiares...';
CREATE TABLE dbo.clientes_familiares (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [tipo] NVARCHAR(30) NOT NULL CHECK (tipo IN ('cercano', 'no convive')),
    [nombre] NVARCHAR(150) NOT NULL,
    [parentesco] NVARCHAR(50) NOT NULL,
    [telefono] NVARCHAR(30) NOT NULL,
    [direccion] NVARCHAR(255) NULL,
    CONSTRAINT FK_clientes_fam_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);
GO

PRINT 'Creando tabla dbo.clientes_laborales...';
CREATE TABLE dbo.clientes_laborales (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [empresa] NVARCHAR(150) NOT NULL,
    [cargo_ocupacion] NVARCHAR(100) NOT NULL,
    [tiempo_laborando] NVARCHAR(50) NOT NULL,
    [sueldo] DECIMAL(18,2) NOT NULL,
    [telefono_empresa] NVARCHAR(30) NULL,
    [direccion_empresa] NVARCHAR(255) NULL,
    CONSTRAINT FK_clientes_lab_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);
GO

PRINT 'Creando tabla dbo.clientes_referencias...';
CREATE TABLE dbo.clientes_referencias (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [nombre] NVARCHAR(150) NOT NULL,
    [telefono] NVARCHAR(30) NOT NULL,
    CONSTRAINT FK_clientes_ref_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);
GO

PRINT 'Creando tabla dbo.prestamos...';
CREATE TABLE dbo.prestamos (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [numero] NVARCHAR(30) NOT NULL UNIQUE,
    [cliente_id] INT NOT NULL,
    [tipo_prestamo_id] INT NOT NULL,
    [monto] DECIMAL(18,2) NOT NULL,
    [plazo] INT NOT NULL,
    [tasa] DECIMAL(8,4) NOT NULL,
    [tipo_plazo_id] INT NOT NULL,
    [tipo_amortizacion_id] INT NOT NULL,
    [incluye_sabado] TINYINT DEFAULT 0 CHECK (incluye_sabado IN (0, 1)),
    [incluye_domingo] TINYINT DEFAULT 0 CHECK (incluye_domingo IN (0, 1)),
    [tipo_mora] NVARCHAR(20) NOT NULL CHECK (tipo_mora IN ('porcentaje', 'monto')),
    [valor_mora] DECIMAL(18,2) NOT NULL,
    [seguro_tipo] NVARCHAR(20) NOT NULL CHECK (seguro_tipo IN ('fijo', 'repartido')),
    [seguro_monto] DECIMAL(18,2) NOT NULL,
    [gasto_cierre] DECIMAL(18,2) NOT NULL,
    [gasto_cierre_financiado] TINYINT DEFAULT 0 CHECK (gasto_cierre_financiado IN (0, 1)),
    [desembolso] DECIMAL(18,2) NOT NULL,
    [fecha_apertura] DATE NOT NULL,
    [fecha_primer_pago] DATE NOT NULL,
    [capital_pendiente] DECIMAL(18,2) NOT NULL,
    [balance_total] DECIMAL(18,2) NOT NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Saldado', 'Renovado', 'Inactivo')),
    [usuario_creacion] NVARCHAR(50) DEFAULT 'admin',
    [fecha_creacion] DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_prestamos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    CONSTRAINT FK_prestamos_tipo_prestamo FOREIGN KEY (tipo_prestamo_id) REFERENCES tipos_prestamo(id),
    CONSTRAINT FK_prestamos_tipo_plazo FOREIGN KEY (tipo_plazo_id) REFERENCES tipos_plazo(id),
    CONSTRAINT FK_prestamos_tipo_amort FOREIGN KEY (tipo_amortizacion_id) REFERENCES tipos_amortizacion(id)
);
GO

PRINT 'Creando tabla dbo.prestamos_cuotas...';
CREATE TABLE dbo.prestamos_cuotas (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [prestamo_id] INT NOT NULL,
    [numero_cuota] INT NOT NULL,
    [fecha_pago] DATE NOT NULL,
    [capital] DECIMAL(18,2) NOT NULL,
    [interes] DECIMAL(18,2) NOT NULL,
    [seguro] DECIMAL(18,2) NOT NULL,
    [gasto_cierre] DECIMAL(18,2) DEFAULT 0,
    [mora_acumulada] DECIMAL(18,2) DEFAULT 0,
    [valor_cuota] DECIMAL(18,2) NOT NULL,
    [capital_pagado] DECIMAL(18,2) DEFAULT 0,
    [interes_pagado] DECIMAL(18,2) DEFAULT 0,
    [seguro_pagado] DECIMAL(18,2) DEFAULT 0,
    [gasto_cierre_pagado] DECIMAL(18,2) DEFAULT 0,
    [mora_pagada] DECIMAL(18,2) DEFAULT 0,
    [balance] DECIMAL(18,2) NOT NULL,
    [estado] NVARCHAR(20) DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Parcial', 'Pagada', 'Vencida')),
    CONSTRAINT FK_cuotas_prestamo FOREIGN KEY (prestamo_id) REFERENCES prestamos(id) ON DELETE CASCADE
);
GO

PRINT 'Creando tabla dbo.recibos_ingreso...';
CREATE TABLE dbo.recibos_ingreso (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [numero] NVARCHAR(30) NOT NULL UNIQUE,
    [prestamo_id] INT NOT NULL,
    [fecha] DATETIME DEFAULT GETDATE(),
    [tipo_pago] NVARCHAR(30) NOT NULL CHECK (tipo_pago IN ('normal', 'abono_capital', 'solo_mora')),
    [monto_recibido] DECIMAL(18,2) NOT NULL,
    [total_mora] DECIMAL(18,2) DEFAULT 0,
    [total_interes] DECIMAL(18,2) DEFAULT 0,
    [total_seguro] DECIMAL(18,2) DEFAULT 0,
    [total_gasto_cierre] DECIMAL(18,2) DEFAULT 0,
    [total_capital] DECIMAL(18,2) DEFAULT 0,
    [balance_anterior] DECIMAL(18,2) NOT NULL,
    [balance_posterior] DECIMAL(18,2) NOT NULL,
    [formato_impreso] NVARCHAR(20) DEFAULT 'POS80' CHECK (formato_impreso IN ('POS80', 'A4')),
    [metodo_pago] NVARCHAR(50) DEFAULT 'Efectivo',
    [detalles_pago] NVARCHAR(255) NULL,
    [estado] NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Anulado')),
    [usuario_creacion] NVARCHAR(50) DEFAULT 'admin',
    [fecha_creacion] DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_recibos_prestamo FOREIGN KEY (prestamo_id) REFERENCES prestamos(id)
);
GO

PRINT 'Creando tabla dbo.recibos_ingreso_detalle...';
CREATE TABLE dbo.recibos_ingreso_detalle (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [recibo_id] INT NOT NULL,
    [cuota_id] INT NOT NULL,
    [mora_aplicada] DECIMAL(18,2) DEFAULT 0,
    [interes_aplicado] DECIMAL(18,2) DEFAULT 0,
    [seguro_aplicado] DECIMAL(18,2) DEFAULT 0,
    [gasto_cierre_aplicado] DECIMAL(18,2) DEFAULT 0,
    [capital_aplicado] DECIMAL(18,2) DEFAULT 0,
    CONSTRAINT FK_recibos_det_recibo FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id) ON DELETE CASCADE,
    CONSTRAINT FK_recibos_det_cuota FOREIGN KEY (cuota_id) REFERENCES prestamos_cuotas(id)
);
GO

PRINT 'Creando tabla dbo.renovaciones...';
CREATE TABLE dbo.renovaciones (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [cliente_id] INT NOT NULL,
    [prestamo_nuevo_id] INT NOT NULL,
    [fecha] DATETIME DEFAULT GETDATE(),
    [total_saldo_cancelado] DECIMAL(18,2) NOT NULL,
    [desembolso_final] DECIMAL(18,2) NOT NULL,
    [usuario_creacion] NVARCHAR(50) DEFAULT 'admin',
    [fecha_creacion] DATETIME DEFAULT GETDATE(),
    CONSTRAINT FK_renovaciones_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id),
    CONSTRAINT FK_renovaciones_prestamo_nuevo FOREIGN KEY (prestamo_nuevo_id) REFERENCES prestamos(id)
);
GO

PRINT 'Creando tabla dbo.renovaciones_detalle...';
CREATE TABLE dbo.renovaciones_detalle (
    [id] INT IDENTITY(1,1) PRIMARY KEY,
    [renovacion_id] INT NOT NULL,
    [prestamo_anterior_id] INT NOT NULL,
    [base_saldo] NVARCHAR(30) NOT NULL CHECK (base_saldo IN ('capital_pendiente', 'balance_fecha', 'balance_general')),
    [monto_cancelado] DECIMAL(18,2) NOT NULL,
    [descuento] DECIMAL(18,2) DEFAULT 0,
    [recibo_id] INT NULL,
    CONSTRAINT FK_renov_det_renovacion FOREIGN KEY (renovacion_id) REFERENCES renovaciones(id) ON DELETE CASCADE,
    CONSTRAINT FK_renov_det_prestamo_ant FOREIGN KEY (prestamo_anterior_id) REFERENCES prestamos(id),
    CONSTRAINT FK_renov_det_recibo FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id)
);
GO

-- =========================================================================
-- 4. ÍNDICES DE ALTO RENDIMIENTO
-- =========================================================================

CREATE NONCLUSTERED INDEX IX_clientes_documento ON dbo.clientes(numero_documento);
CREATE NONCLUSTERED INDEX IX_prestamos_cliente ON dbo.prestamos(cliente_id);
CREATE NONCLUSTERED INDEX IX_prestamos_estado ON dbo.prestamos(estado);
CREATE NONCLUSTERED INDEX IX_cuotas_prestamo ON dbo.prestamos_cuotas(prestamo_id);
CREATE NONCLUSTERED INDEX IX_cuotas_estado ON dbo.prestamos_cuotas(estado);
CREATE NONCLUSTERED INDEX IX_recibos_prestamo ON dbo.recibos_ingreso(prestamo_id);
CREATE NONCLUSTERED INDEX IX_renovaciones_cliente ON dbo.renovaciones(cliente_id);
GO

-- =========================================================================
-- 5. POBLACIÓN DE DATOS SEMILLA (DML - INSERCIÓN CON IDENTITY_INSERT)
-- =========================================================================

PRINT 'Insertando datos semilla en dbo.usuarios (3 registros)...';
SET IDENTITY_INSERT dbo.usuarios ON;

INSERT INTO dbo.usuarios ([id], [nombre], [usuario], [correo], [password_hash], [salt], [rol], [estado], [ultimo_login], [fecha_creacion], [foto]) VALUES (1, N'Administrador General', N'admin', N'admin@prestamos.com', N'550ee25bf2bccc17c5bdb337b4ed3a4dea4c47852e3b093a687cb118632fda2ca9f2e054b0448a1fd621f382badacbb2bfec5fd0f3e3f69ae50d21a5aad8b17d', N'227908b1820f0214217591188cbf5c13', N'Administrador', N'Activo', N'2026-11-22T04:44:45.515Z', N'2026-11-17 23:03:23', NULL);
INSERT INTO dbo.usuarios ([id], [nombre], [usuario], [correo], [password_hash], [salt], [rol], [estado], [ultimo_login], [fecha_creacion], [foto]) VALUES (2, N'Laura Méndez (Oficial)', N'oficial', N'oficial@prestamos.com', N'9305c70b5207fc615f1965f133804290a3c74a8cec1008bf46c492faff8424c7c0c058f6ba4366fcf3e925a42b7a78045e2e0a379738765c71cf964743a276d2', N'0bc5537d25575c291d96fc7948ab99dd', N'Oficial', N'Activo', NULL, N'2026-11-17 23:03:23', NULL);
INSERT INTO dbo.usuarios ([id], [nombre], [usuario], [correo], [password_hash], [salt], [rol], [estado], [ultimo_login], [fecha_creacion], [foto]) VALUES (3, N'Carlos Santana (Cajero)', N'cajero', N'cajero@prestamos.com', N'ad154cb5902496b599e70b9329a87e629fbb033f33029f31e2d33146c67ab61328d20a9bb7b1142d87c88a26293ad8bd532dba433b283de5a9f838112aa68194', N'7f60fa23831132493a364e857a498326', N'Cajero', N'Activo', NULL, N'2026-11-17 23:03:23', NULL);

SET IDENTITY_INSERT dbo.usuarios OFF;
GO

PRINT 'Insertando datos semilla en dbo.tipos_documento (3 registros)...';
SET IDENTITY_INSERT dbo.tipos_documento ON;

INSERT INTO dbo.tipos_documento ([id], [nombre], [mascara], [longitud], [estado]) VALUES (1, N'Cédula', N'###-#######-#', 11, N'Activo');
INSERT INTO dbo.tipos_documento ([id], [nombre], [mascara], [longitud], [estado]) VALUES (2, N'RNC', N'#-##-#####-#', 9, N'Activo');
INSERT INTO dbo.tipos_documento ([id], [nombre], [mascara], [longitud], [estado]) VALUES (3, N'Pasaporte', N'AAAAAAAAA', 9, N'Activo');

SET IDENTITY_INSERT dbo.tipos_documento OFF;
GO

PRINT 'Insertando datos semilla en dbo.nacionalidades (5 registros)...';
SET IDENTITY_INSERT dbo.nacionalidades ON;

INSERT INTO dbo.nacionalidades ([id], [nombre]) VALUES (1, N'Dominicana');
INSERT INTO dbo.nacionalidades ([id], [nombre]) VALUES (2, N'Española');
INSERT INTO dbo.nacionalidades ([id], [nombre]) VALUES (3, N'Estadounidense');
INSERT INTO dbo.nacionalidades ([id], [nombre]) VALUES (4, N'Venezolana');
INSERT INTO dbo.nacionalidades ([id], [nombre]) VALUES (5, N'Colombiana');

SET IDENTITY_INSERT dbo.nacionalidades OFF;
GO

PRINT 'Insertando datos semilla en dbo.tipos_prestamo (5 registros)...';
SET IDENTITY_INSERT dbo.tipos_prestamo ON;

INSERT INTO dbo.tipos_prestamo ([id], [nombre], [descripcion], [estado], [usuario_creacion], [fecha_creacion]) VALUES (1, N'Personal', N'Préstamo para consumo y gastos personales sin garantía prendaria.', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.tipos_prestamo ([id], [nombre], [descripcion], [estado], [usuario_creacion], [fecha_creacion]) VALUES (2, N'Vehículo', N'Financiamiento vehicular para adquisición de automóviles.', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.tipos_prestamo ([id], [nombre], [descripcion], [estado], [usuario_creacion], [fecha_creacion]) VALUES (3, N'Comercial', N'Capital de trabajo para pequeños y medianos comercios.', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.tipos_prestamo ([id], [nombre], [descripcion], [estado], [usuario_creacion], [fecha_creacion]) VALUES (4, N'Hipotecario', N'Adquisición o remodelación de bienes inmuebles.', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.tipos_prestamo ([id], [nombre], [descripcion], [estado], [usuario_creacion], [fecha_creacion]) VALUES (5, N'Consolidación', N'Consolidación y unificación de múltiples deudas.', N'Activo', N'admin', N'2026-11-17 23:03:23');

SET IDENTITY_INSERT dbo.tipos_prestamo OFF;
GO

PRINT 'Insertando datos semilla en dbo.tipos_plazo (9 registros)...';
SET IDENTITY_INSERT dbo.tipos_plazo ON;

INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (1, N'Diario', N'diario', 1, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (2, N'Interdiario', N'interdiario', 2, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (3, N'Semanal', N'semanal', 7, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (4, N'Intersemanal (14 días)', N'intersemanal', 14, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (5, N'Quincenal', N'quincenal', 15, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (6, N'Mensual', N'mensual', 30, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (7, N'Trimestral', N'trimestral', 90, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (8, N'Semestral', N'semestral', 180, N'Activo');
INSERT INTO dbo.tipos_plazo ([id], [nombre], [codigo], [dias], [estado]) VALUES (9, N'Anual', N'anual', 360, N'Activo');

SET IDENTITY_INSERT dbo.tipos_plazo OFF;
GO

PRINT 'Insertando datos semilla en dbo.tipos_amortizacion (3 registros)...';
SET IDENTITY_INSERT dbo.tipos_amortizacion ON;

INSERT INTO dbo.tipos_amortizacion ([id], [nombre], [codigo], [descripcion]) VALUES (1, N'Saldo Absoluto', N'absoluto', N'Capital e interés fijos/iguales en todas las cuotas.');
INSERT INTO dbo.tipos_amortizacion ([id], [nombre], [codigo], [descripcion]) VALUES (2, N'Saldo Insoluto', N'insoluto', N'Cuota constante, capital creciente e interés decreciente sobre saldo pendiente.');
INSERT INTO dbo.tipos_amortizacion ([id], [nombre], [codigo], [descripcion]) VALUES (3, N'Saldo Fijo', N'fijo', N'Solo genera una cuota a la vez; la siguiente cuota se genera al saldar la anterior.');

SET IDENTITY_INSERT dbo.tipos_amortizacion OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes (12 registros)...';
SET IDENTITY_INSERT dbo.clientes ON;

INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (1, 1, N'001-1234567-1', N'Juan Alberto', N'Pérez Rosario', 1, N'1985-04-12', N'Casado', N'juan.perez@example.com', N'Av. 27 de Febrero #102, Ensanche Miraflores, Santo Domingo', N'Frente a la farmacia Carol', 250000, N'Excelente', NULL, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (2, 1, N'001-9876543-2', N'María Elena', N'Gómez Santos', 1, N'1990-08-25', N'Soltera', N'maria.gomez@example.com', N'Calle El Sol #45, Los Pepines, Santiago', N'Próximo al Monumento', 180000, N'Bueno', 1, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (3, 1, N'002-3456789-3', N'Carlos Manuel', N'Rodríguez Peña', 1, N'1982-11-03', N'Casado', N'carlos.rodriguez@example.com', N'Calle Duarte #12, Baní, Peravia', N'Al lado del Colmado San Juan', 150000, N'Bueno', 1, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (4, 2, N'1-01-87654-2', N'Ferretería El Progreso SRL', N'Representada por Luis Báez', 1, N'1978-02-15', N'Casado', N'admin@ferreteriaelprogreso.do', N'Av. San Vicente de Paúl #88, SDE', N'Casi esquina Carretera Mella', 500000, N'Excelente', 2, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (5, 1, N'001-5551234-4', N'Ana Luisa', N'Mendoza Castillo', 1, N'1993-06-18', N'Soltera', N'ana.mendoza@example.com', N'Calle Las Damas #15, Ciudad Colonial', N'Cerca del Alcázar de Colón', 120000, N'Regular', 3, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (6, 3, N'RD7890123', N'David Michael', N'Smith Johnson', 3, N'1980-09-30', N'Casado', N'david.smith@example.com', N'Calle Principal #4, Las Terrenas, Samaná', N'Residencial Palmeras Apto 3B', 300000, N'Excelente', 2, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (7, 1, N'031-7654321-5', N'Rosa Margarita', N'Vargas Lora', 1, N'1988-12-05', N'Casada', N'rosa.vargas@example.com', N'Av. Hermanas Mirabal #200, Villa Mella, SDN', N'Frente a la parada del Metro', 90000, N'Bueno', 5, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (8, 1, N'001-4448888-6', N'Pedro José', N'Almonte Tejada', 1, N'1995-01-20', N'Soltero', N'pedro.almonte@example.com', N'Calle Restauración #77, La Vega', N'Detrás de la Catedral', 100000, N'Regular', 1, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (9, 1, N'402-9991111-7', N'Yomaira', N'Bautista Reyes', 1, N'1992-07-14', N'Unión Libre', N'yomaira.bautista@example.com', N'Calle Hostos #33, San Cristóbal', N'Frente al parque central', 140000, N'Bueno', 7, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (10, 1, N'001-7772222-8', N'Manuel Emilio', N'Guzmán Santana', 1, N'1987-03-22', N'Casado', N'manuel.guzman@example.com', N'Av. Charles Sumner #50, Los Prados, DN', N'Torre Ejecutiva 4to piso', 350000, N'Excelente', 3, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (11, 2, N'1-32-44556-9', N'Inversiones Cibao SRL', N'Representada por Laura Cruz', 1, N'1984-10-10', N'Casada', N'contacto@inversionescibao.com', N'Av. Bartolomé Colón #15, Santiago', N'Edificio Empresarial', 600000, N'Excelente', 10, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes ([id], [tipo_documento_id], [numero_documento], [nombres], [apellidos], [nacionalidad_id], [fecha_nacimiento], [estado_civil], [correo], [direccion], [referencia_direccion], [limite_credito], [clasificacion], [id_garante], [estado], [usuario_creacion], [fecha_creacion]) VALUES (12, 1, N'001-3337777-9', N'Francisco', N'Torres Morales', 1, N'1975-05-08', N'Divorciado', N'francisco.torres@example.com', N'Calle 5ta #19, Los Mina, SDE', N'Frente a la escuela primaria', 110000, N'Regular', 2, N'Activo', N'admin', N'2026-11-17 23:03:23');

SET IDENTITY_INSERT dbo.clientes OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes_telefonos (17 registros)...';
SET IDENTITY_INSERT dbo.clientes_telefonos ON;

INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (1, 1, N'celular', N'809-555-0101', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (2, 1, N'trabajo', N'809-555-0102', 0);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (3, 2, N'celular', N'809-555-0201', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (4, 2, N'casa', N'809-555-0202', 0);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (5, 3, N'celular', N'829-555-0301', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (6, 4, N'trabajo', N'809-555-0401', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (7, 4, N'celular', N'849-555-0402', 0);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (8, 5, N'celular', N'809-555-0501', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (9, 6, N'celular', N'829-555-0601', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (10, 7, N'celular', N'809-555-0701', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (11, 7, N'casa', N'809-555-0702', 0);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (12, 8, N'celular', N'849-555-0801', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (13, 9, N'celular', N'809-555-0901', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (14, 10, N'celular', N'829-555-1001', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (15, 10, N'trabajo', N'809-555-1002', 0);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (16, 11, N'trabajo', N'809-555-1101', 1);
INSERT INTO dbo.clientes_telefonos ([id], [cliente_id], [tipo], [numero], [principal]) VALUES (17, 12, N'celular', N'809-555-1201', 1);

SET IDENTITY_INSERT dbo.clientes_telefonos OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes_garantes (11 registros)...';
SET IDENTITY_INSERT dbo.clientes_garantes ON;

INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (1, 2, 1, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (2, 3, 1, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (3, 4, 2, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (4, 5, 3, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (5, 6, 2, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (6, 7, 5, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (7, 8, 1, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (8, 9, 7, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (9, 10, 3, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (10, 11, 10, N'2026-11-17 23:03:23');
INSERT INTO dbo.clientes_garantes ([id], [cliente_id], [garante_id], [fecha_asignacion]) VALUES (11, 12, 2, N'2026-11-17 23:03:23');

SET IDENTITY_INSERT dbo.clientes_garantes OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes_familiares (6 registros)...';
SET IDENTITY_INSERT dbo.clientes_familiares ON;

INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (1, 1, N'cercano', N'Laura Patricia Guzmán', N'Esposa', N'809-555-0199', N'Av. 27 de Febrero #102, DN');
INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (2, 1, N'no convive', N'Roberto Pérez', N'Hermano', N'809-555-0198', N'Calle México #14, San Pedro de Macorís');
INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (3, 2, N'cercano', N'Esteban Gómez', N'Padre', N'809-555-0299', N'Calle El Sol #45, Santiago');
INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (4, 2, N'no convive', N'Patricia Gómez', N'Hermana', N'809-555-0298', N'Av. Estrella Sadhalá #12, Santiago');
INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (5, 3, N'cercano', N'Sandra Peña de Rodríguez', N'Esposa', N'829-555-0399', N'Calle Duarte #12, Baní');
INSERT INTO dbo.clientes_familiares ([id], [cliente_id], [tipo], [nombre], [parentesco], [telefono], [direccion]) VALUES (6, 3, N'no convive', N'Julio Rodríguez', N'Padre', N'829-555-0398', N'Calle Sánchez #5, Azua');

SET IDENTITY_INSERT dbo.clientes_familiares OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes_laborales (12 registros)...';
SET IDENTITY_INSERT dbo.clientes_laborales ON;

INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (1, 1, N'Banco de Reservas', N'Gerente de Sucursal', N'6 años', 95000, N'809-960-0000', N'Av. Winston Churchill #100, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (2, 2, N'Claro Dominicana', N'Especialista en Marketing', N'4 años', 65000, N'809-220-0000', N'Av. John F. Kennedy #50, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (3, 3, N'Nestlé Dominicana', N'Supervisor de Logística', N'5 años', 55000, N'809-508-0000', N'Zona Industrial de Herrera');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (4, 4, N'Ferretería El Progreso SRL', N'Director General', N'12 años', 180000, N'809-555-0401', N'Av. San Vicente de Paúl #88, SDE');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (5, 5, N'Ministerio de Educación', N'Docente Técnico', N'3 años', 48000, N'809-688-9700', N'Av. Máximo Gómez #23, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (6, 6, N'Caribe Hospitality Corp', N'Gerente Hotelero', N'8 años', 140000, N'809-240-5000', N'Las Terrenas, Samaná');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (7, 7, N'ARS Humano', N'Representante de Servicio', N'2 años', 38000, N'809-476-3535', N'Av. Lope de Vega #32, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (8, 8, N'Distribuidora Corripio', N'Ejecutivo de Ventas', N'1 año y medio', 42000, N'809-567-8900', N'Av. San Martín #120, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (9, 9, N'Industrias Banilejas (INDUBAN)', N'Analista Contable', N'4 años', 50000, N'809-535-2141', N'Av. Independencia #400, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (10, 10, N'Grupo Ramos', N'Subgerente de Operaciones', N'7 años', 115000, N'809-472-4444', N'Av. Luperón #12, DN');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (11, 11, N'Inversiones Cibao SRL', N'Directora Financiera', N'9 años', 210000, N'809-555-1101', N'Av. Bartolomé Colón #15, Santiago');
INSERT INTO dbo.clientes_laborales ([id], [cliente_id], [empresa], [cargo_ocupacion], [tiempo_laborando], [sueldo], [telefono_empresa], [direccion_empresa]) VALUES (12, 12, N'Talleres Unidos', N'Mecánico Industrial', N'10 años', 45000, N'809-591-2300', N'Carretera Mella km 8, SDE');

SET IDENTITY_INSERT dbo.clientes_laborales OFF;
GO

PRINT 'Insertando datos semilla en dbo.clientes_referencias (36 registros)...';
SET IDENTITY_INSERT dbo.clientes_referencias ON;

INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (1, 1, N'Ing. Marcos Taveras', N'809-555-9001');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (2, 1, N'Lic. Claudia Santana', N'809-555-9002');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (3, 1, N'Dr. Fernando Ortiz', N'809-555-9003');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (4, 2, N'Miguel Ángel Cáceres', N'809-555-9011');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (5, 2, N'Carolina Henríquez', N'809-555-9012');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (6, 2, N'Roberto Méndez', N'809-555-9013');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (7, 3, N'Ramón Emilio Díaz', N'829-555-9021');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (8, 3, N'Sonia Altagracia Cruz', N'829-555-9022');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (9, 3, N'José Manuel Pimentel', N'829-555-9023');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (10, 4, N'Ing. Federico Sterling', N'809-555-9031');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (11, 4, N'Lic. Andrés Valenzuela', N'809-555-9032');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (12, 4, N'Dra. Miriam Betances', N'809-555-9033');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (13, 5, N'Carmen Julia Rosario', N'809-555-9041');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (14, 5, N'Eduardo Cuevas', N'809-555-9042');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (15, 5, N'Altagracia Soto', N'809-555-9043');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (16, 6, N'Robert Vance', N'829-555-9051');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (17, 6, N'Elena Morales', N'829-555-9052');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (18, 6, N'Patrick Dupont', N'829-555-9053');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (19, 7, N'Mercedes Paulino', N'809-555-9061');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (20, 7, N'Dionisio Ferreira', N'809-555-9062');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (21, 7, N'Wanda Severino', N'809-555-9063');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (22, 8, N'Cristian Ventura', N'849-555-9071');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (23, 8, N'Yamilka De la Rosa', N'849-555-9072');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (24, 8, N'Nelson Encarnación', N'849-555-9073');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (25, 9, N'Félix Antonio Gil', N'809-555-9081');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (26, 9, N'Yudelka Ceballos', N'809-555-9082');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (27, 9, N'Kelvin Coronado', N'809-555-9083');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (28, 10, N'Lic. Osvaldo Pichardo', N'829-555-9091');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (29, 10, N'Ing. Gina Moreta', N'829-555-9092');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (30, 10, N'Arq. Guillermo Bello', N'829-555-9093');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (31, 11, N'Dr. Joaquín Balaguer Jr.', N'809-555-9101');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (32, 11, N'Lic. Vilma Espinal', N'809-555-9102');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (33, 11, N'Ing. Celso Marranzini', N'809-555-9103');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (34, 12, N'Héctor Bienvenido Ruiz', N'809-555-9111');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (35, 12, N'Gladys Martínez', N'809-555-9112');
INSERT INTO dbo.clientes_referencias ([id], [cliente_id], [nombre], [telefono]) VALUES (36, 12, N'Wilkin de León', N'809-555-9113');

SET IDENTITY_INSERT dbo.clientes_referencias OFF;
GO

PRINT 'Insertando datos semilla en dbo.prestamos (8 registros)...';
SET IDENTITY_INSERT dbo.prestamos ON;

INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (1, N'PREST-2026-0001', 1, 1, 80000, 12, 3, 6, 2, 0, 0, N'porcentaje', 5, N'repartido', 1200, 1500, 1, 80000, N'2026-08-01', N'2026-09-01', 68556.95, 99143.6, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (2, N'PREST-2026-0002', 2, 2, 50000, 6, 2.5, 5, 1, 0, 0, N'porcentaje', 5, N'fijo', 250, 1000, 0, 49000, N'2026-09-01', N'2026-09-15', 50000, 55250, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (3, N'PREST-2026-0003', 3, 1, 30000, 8, 2, 3, 3, 0, 0, N'monto', 300, N'fijo', 100, 500, 0, 29500, N'2026-10-01', N'2026-10-08', 26250, 31430, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (4, N'PREST-2026-0004', 4, 3, 200000, 10, 2.8, 6, 2, 0, 0, N'porcentaje', 5, N'repartido', 2000, 3000, 0, 197000, N'2026-11-10', N'2026-12-10', 150000, 234074.19, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (5, N'PREST-2026-0005', 6, 2, 40000, 4, 2, 4, 1, 0, 0, N'monto', 200, N'fijo', 150, 800, 0, 39200, N'2026-07-01', N'2026-07-15', 0, 42093.32, N'Saldado', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (6, N'PREST-2026-0006', 7, 1, 25000, 15, 3.5, 1, 1, 0, 0, N'porcentaje', 5, N'fijo', 50, 300, 1, 25000, N'2026-11-01', N'2026-11-02', 25000, 26487.55, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (7, N'PREST-2026-0007', 8, 4, 60000, 4, 2.2, 7, 2, 0, 0, N'porcentaje', 5, N'repartido', 800, 1200, 0, 58800, N'2026-06-01', N'2026-09-01', 16467.18, 71016.01, N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.prestamos ([id], [numero], [cliente_id], [tipo_prestamo_id], [monto], [plazo], [tasa], [tipo_plazo_id], [tipo_amortizacion_id], [incluye_sabado], [incluye_domingo], [tipo_mora], [valor_mora], [seguro_tipo], [seguro_monto], [gasto_cierre], [gasto_cierre_financiado], [desembolso], [fecha_apertura], [fecha_primer_pago], [capital_pendiente], [balance_total], [estado], [usuario_creacion], [fecha_creacion]) VALUES (8, N'PREST-2026-0008', 9, 1, 35000, 6, 3, 5, 1, 0, 0, N'monto', 250, N'fijo', 100, 700, 1, 35000, N'2026-10-01', N'2026-10-15', 29166.67, 39450, N'Activo', N'admin', N'2026-11-17 23:03:23');

SET IDENTITY_INSERT dbo.prestamos OFF;
GO

PRINT 'Insertando datos semilla en dbo.prestamos_cuotas (59 registros)...';
SET IDENTITY_INSERT dbo.prestamos_cuotas ON;

INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (1, 1, 1, N'2026-09-01', 5636.97, 2400, 100, 125, 0, 8261.97, 5636.969999999999, 2400, 100, 125, 0, 74363.03, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (2, 1, 2, N'2026-10-01', 5806.08, 2230.89, 100, 125, 0, 8261.97, 5806.08, 2230.89, 100, 125, 0, 68556.95, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (3, 1, 3, N'2026-11-01', 5980.26, 2056.71, 100, 125, 413.1, 8261.97, 0, 0, 0, 0, 0, 62576.69, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (4, 1, 4, N'2026-12-01', 6159.67, 1877.3, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 56417.02, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (5, 1, 5, N'2027-01-01', 6344.46, 1692.51, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 50072.56, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (6, 1, 6, N'2027-02-01', 6534.79, 1502.18, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 43537.77, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (7, 1, 7, N'2027-03-01', 6730.84, 1306.13, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 36806.93, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (8, 1, 8, N'2027-04-01', 6932.76, 1104.21, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 29874.17, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (9, 1, 9, N'2027-05-01', 7140.74, 896.23, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 22733.43, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (10, 1, 10, N'2027-06-01', 7354.97, 682, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 15378.46, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (11, 1, 11, N'2027-07-01', 7575.62, 461.35, 100, 125, 0, 8261.97, 0, 0, 0, 0, 0, 7802.84, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (12, 1, 12, N'2027-08-01', 7802.84, 234.09, 100, 125, 0, 8261.93, 0, 0, 0, 0, 0, 0, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (13, 2, 1, N'2026-09-15', 8333.33, 625, 250, 0, 460.42, 9208.33, 0, 0, 0, 0, 0, 41666.67, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (14, 2, 2, N'2026-09-30', 8333.33, 625, 250, 0, 460.42, 9208.33, 0, 0, 0, 0, 0, 33333.34, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (15, 2, 3, N'2026-10-15', 8333.33, 625, 250, 0, 460.42, 9208.33, 0, 0, 0, 0, 0, 25000.01, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (16, 2, 4, N'2026-10-30', 8333.33, 625, 250, 0, 460.42, 9208.33, 0, 0, 0, 0, 0, 16666.68, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (17, 2, 5, N'2026-11-14', 8333.33, 625, 250, 0, 460.42, 9208.33, 0, 0, 0, 0, 0, 8333.35, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (18, 2, 6, N'2026-11-29', 8333.35, 625, 250, 0, 0, 9208.35, 0, 0, 0, 0, 0, 0, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (19, 3, 1, N'2026-10-08', 3750, 140, 100, 0, 0, 3990, 3750, 140, 100, 0, 0, 26250, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (20, 3, 2, N'2026-10-15', 3750, 140, 100, 0, 300, 3990, 0, 0, 0, 0, 0, 26250, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (21, 4, 1, N'2026-12-10', 13205.56, 4200, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 136794.44, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (22, 4, 2, N'2027-01-10', 13575.32, 3830.24, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 123219.12, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (23, 4, 3, N'2027-02-10', 13955.42, 3450.14, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 109263.7, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (24, 4, 4, N'2027-03-10', 14346.18, 3059.38, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 94917.52, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (25, 4, 5, N'2027-04-10', 14747.87, 2657.69, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 80169.65, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (26, 4, 6, N'2027-05-10', 15160.81, 2244.75, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 65008.84, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (27, 4, 7, N'2027-06-10', 15585.31, 1820.25, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 49423.53, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (28, 4, 8, N'2027-07-10', 16021.7, 1383.86, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 33401.83, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (29, 4, 9, N'2027-08-10', 16470.31, 935.25, 200, 0, 0, 17605.56, 0, 0, 0, 0, 0, 16931.52, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (30, 4, 10, N'2027-09-10', 16931.52, 474.08, 200, 0, 0, 17605.6, 0, 0, 0, 0, 0, 0, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (31, 5, 1, N'2026-07-15', 10000, 373.33, 150, 0, 0, 10523.33, 10000, 373.33, 150, 0, 0, 30000, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (32, 5, 2, N'2026-07-29', 10000, 373.33, 150, 0, 0, 10523.33, 10000, 373.33, 150, 0, 0, 20000, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (33, 5, 3, N'2026-08-12', 10000, 373.33, 150, 0, 0, 10523.33, 10000, 373.33, 150, 0, 0, 10000, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (34, 5, 4, N'2026-08-26', 10000, 373.33, 150, 0, 0, 10523.33, 10000, 373.33, 150, 0, 0, 0, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (35, 6, 1, N'2026-11-02', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 23333.33, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (36, 6, 2, N'2026-11-03', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 21666.66, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (37, 6, 3, N'2026-11-04', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 19999.99, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (38, 6, 4, N'2026-11-05', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 18333.32, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (39, 6, 5, N'2026-11-06', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 16666.65, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (40, 6, 6, N'2026-11-09', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 14999.98, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (41, 6, 7, N'2026-11-10', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 13333.31, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (42, 6, 8, N'2026-11-11', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 11666.64, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (43, 6, 9, N'2026-11-12', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 9999.97, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (44, 6, 10, N'2026-11-13', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 8333.3, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (45, 6, 11, N'2026-11-16', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 6666.63, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (46, 6, 12, N'2026-11-17', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 4999.96, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (47, 6, 13, N'2026-11-18', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 3333.29, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (48, 6, 14, N'2026-11-19', 1666.67, 29.17, 50, 20, 88.29, 1765.84, 0, 0, 0, 0, 0, 1666.62, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (49, 6, 15, N'2026-11-20', 1666.62, 29.17, 50, 20, 88.29, 1765.79, 0, 0, 0, 0, 0, 0, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (50, 7, 1, N'2026-09-01', 13594, 3960, 200, 0, 887.7, 17754, 13594, 3960, 200, 0, 887.7, 46406, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (51, 7, 2, N'2026-11-30', 14491.2, 3062.8, 200, 0, 0, 17754, 14491.2, 3062.8, 200, 0, 0, 31914.8, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (52, 7, 3, N'2027-02-28', 15447.62, 2106.38, 200, 0, 0, 17754, 15447.619999999999, 2106.38, 200, 0, 0, 16467.18, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (53, 7, 4, N'2027-05-29', 16467.18, 1086.83, 200, 0, 0, 17754.01, 0, 0, 0, 0, 0, 0, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (54, 8, 1, N'2026-10-15', 5833.33, 525, 100, 116.67, 250, 6575, 5833.33, 525, 100, 116.67, 250, 29166.67, N'Pagada');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (55, 8, 2, N'2026-10-30', 5833.33, 525, 100, 116.67, 250, 6575, 0, 0, 0, 0, 0, 23333.34, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (56, 8, 3, N'2026-11-14', 5833.33, 525, 100, 116.67, 250, 6575, 0, 0, 0, 0, 0, 17500.01, N'Vencida');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (57, 8, 4, N'2026-11-29', 5833.33, 525, 100, 116.67, 0, 6575, 0, 0, 0, 0, 0, 11666.68, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (58, 8, 5, N'2026-12-14', 5833.33, 525, 100, 116.67, 0, 6575, 0, 0, 0, 0, 0, 5833.35, N'Pendiente');
INSERT INTO dbo.prestamos_cuotas ([id], [prestamo_id], [numero_cuota], [fecha_pago], [capital], [interes], [seguro], [gasto_cierre], [mora_acumulada], [valor_cuota], [capital_pagado], [interes_pagado], [seguro_pagado], [gasto_cierre_pagado], [mora_pagada], [balance], [estado]) VALUES (59, 8, 6, N'2026-12-29', 5833.35, 525, 100, 116.65, 0, 6575, 0, 0, 0, 0, 0, 0, N'Pendiente');

SET IDENTITY_INSERT dbo.prestamos_cuotas OFF;
GO

PRINT 'Insertando datos semilla en dbo.recibos_ingreso (12 registros)...';
SET IDENTITY_INSERT dbo.recibos_ingreso ON;

INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (1, N'REC-2026-0001', 1, N'2026-09-01T00:00:00.000Z', N'normal', 8261.97, 0, 2400, 100, 125, 5636.969999999999, 80000, 74363.03, N'POS80', N'Transferencia', N'Pago cuota 1 en fecha', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (2, N'REC-2026-0002', 1, N'2026-10-01T00:00:00.000Z', N'normal', 8261.97, 0, 2230.89, 100, 125, 5806.08, 74363.03, 68556.95, N'POS80', N'Efectivo', N'Pago cuota 2 en fecha', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (3, N'REC-2026-0003', 3, N'2026-10-08T00:00:00.000Z', N'normal', 3990, 0, 140, 100, 0, 3750, 30000, 26250, N'POS80', N'Efectivo', N'Pago cuota 1 saldo fijo', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (4, N'REC-2026-0004', 4, N'2026-11-17T23:03:23.274Z', N'abono_capital', 50000, 0, 0, 0, 0, 50000, 200000, 150000, N'POS80', N'Cheque', N'Abono extraordinario a capital', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (5, N'REC-2026-0005', 5, N'2026-07-15T00:00:00.000Z', N'normal', 10523.33, 0, 373.33, 150, 0, 10000, 40000, 30000, N'POS80', N'Efectivo', N'Saldando cuota #1', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (6, N'REC-2026-0006', 5, N'2026-07-29T00:00:00.000Z', N'normal', 10523.33, 0, 373.33, 150, 0, 10000, 30000, 20000, N'POS80', N'Efectivo', N'Saldando cuota #2', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (7, N'REC-2026-0007', 5, N'2026-08-12T00:00:00.000Z', N'normal', 10523.33, 0, 373.33, 150, 0, 10000, 20000, 10000, N'POS80', N'Efectivo', N'Saldando cuota #3', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (8, N'REC-2026-0008', 5, N'2026-08-26T00:00:00.000Z', N'normal', 10523.33, 0, 373.33, 150, 0, 10000, 10000, 0, N'POS80', N'Efectivo', N'Saldando cuota #4', N'Activo', N'admin', N'2026-11-17 23:03:23');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (9, N'REC-2026-0009', 8, N'2026-11-18T19:38:55.106Z', N'normal', 6825, 250, 525, 100, 116.67, 5833.33, 35000, 29166.67, N'POS80', N'Efectivo', N'', N'Activo', N'admin', N'2026-11-18 19:38:55');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (10, N'REC-2026-0010', 7, N'2026-11-20T16:34:20.932Z', N'normal', 18641.7, 887.7, 3960, 200, 0, 13594, 60000, 46406, N'POS80', N'Efectivo', N'', N'Activo', N'admin', N'2026-11-20 16:34:20');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (11, N'REC-2026-0011', 7, N'2026-11-20T23:12:13.649Z', N'normal', 17754, 0, 3062.8, 200, 0, 14491.2, 46406, 31914.8, N'POS80', N'Efectivo', N'', N'Activo', N'admin', N'2026-11-20 23:12:13');
INSERT INTO dbo.recibos_ingreso ([id], [numero], [prestamo_id], [fecha], [tipo_pago], [monto_recibido], [total_mora], [total_interes], [total_seguro], [total_gasto_cierre], [total_capital], [balance_anterior], [balance_posterior], [formato_impreso], [metodo_pago], [detalles_pago], [estado], [usuario_creacion], [fecha_creacion]) VALUES (12, N'REC-2026-0012', 7, N'2026-11-21T17:15:36.935Z', N'normal', 17754, 0, 2106.38, 200, 0, 15447.619999999999, 31914.8, 16467.18, N'POS80', N'Efectivo', N'', N'Activo', N'admin', N'2026-11-21 17:15:36');

SET IDENTITY_INSERT dbo.recibos_ingreso OFF;
GO

PRINT 'Insertando datos semilla en dbo.recibos_ingreso_detalle (12 registros)...';
SET IDENTITY_INSERT dbo.recibos_ingreso_detalle ON;

INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (1, 1, 1, 0, 2400, 100, 125, 5636.969999999999);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (2, 2, 2, 0, 2230.89, 100, 125, 5806.08);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (3, 3, 19, 0, 140, 100, 0, 3750);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (4, 4, 21, 0, 0, 0, 0, 50000);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (5, 5, 31, 0, 373.33, 150, 0, 10000);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (6, 6, 32, 0, 373.33, 150, 0, 10000);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (7, 7, 33, 0, 373.33, 150, 0, 10000);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (8, 8, 34, 0, 373.33, 150, 0, 10000);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (9, 9, 54, 250, 525, 100, 116.67, 5833.33);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (10, 10, 50, 887.7, 3960, 200, 0, 13594);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (11, 11, 51, 0, 3062.8, 200, 0, 14491.2);
INSERT INTO dbo.recibos_ingreso_detalle ([id], [recibo_id], [cuota_id], [mora_aplicada], [interes_aplicado], [seguro_aplicado], [gasto_cierre_aplicado], [capital_aplicado]) VALUES (12, 12, 52, 0, 2106.38, 200, 0, 15447.619999999999);

SET IDENTITY_INSERT dbo.recibos_ingreso_detalle OFF;
GO

-- =========================================================================
-- 6. VERIFICACIÓN FINAL DEL ESQUEMA Y TOTAL DE REGISTROS
-- =========================================================================
SELECT 
    t.name AS [Tabla],
    p.rows AS [Total_Registros]
FROM sys.tables t
INNER JOIN sys.partitions p ON t.object_id = p.object_id AND p.index_id IN (0, 1)
ORDER BY t.name;
GO

PRINT '==================================================================';
PRINT ' BASE DE DATOS SQL SERVER GENERADA Y POBLADA CON ÉXITO (100%)    ';
PRINT '==================================================================';
GO
