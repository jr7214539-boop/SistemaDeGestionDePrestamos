import { db } from '../src/server/db/database.js';
import fs from 'fs';
import path from 'path';

console.log('Generando script para Microsoft SQL Server (T-SQL)...');

const tableDefinitions = [
  {
    name: 'usuarios',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(150) NOT NULL' },
      { name: 'usuario', type: 'NVARCHAR(50) NOT NULL UNIQUE' },
      { name: 'correo', type: 'NVARCHAR(100) NULL UNIQUE' },
      { name: 'password_hash', type: 'NVARCHAR(256) NOT NULL' },
      { name: 'salt', type: 'NVARCHAR(64) NOT NULL' },
      { name: 'rol', type: "NVARCHAR(20) NOT NULL CHECK (rol IN ('Administrador', 'Oficial', 'Cajero'))" },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))" },
      { name: 'ultimo_login', type: 'DATETIME NULL' },
      { name: 'foto', type: 'NVARCHAR(MAX) NULL' },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ]
  },
  {
    name: 'tipos_documento',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(50) NOT NULL UNIQUE' },
      { name: 'mascara', type: 'NVARCHAR(50) NULL' },
      { name: 'longitud', type: 'INT NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))" }
    ]
  },
  {
    name: 'nacionalidades',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(80) NOT NULL UNIQUE' }
    ]
  },
  {
    name: 'tipos_prestamo',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(80) NOT NULL UNIQUE' },
      { name: 'descripcion', type: 'NVARCHAR(255) NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))" },
      { name: 'usuario_creacion', type: "NVARCHAR(50) DEFAULT 'admin'" },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ]
  },
  {
    name: 'tipos_plazo',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(80) NOT NULL UNIQUE' },
      { name: 'codigo', type: 'NVARCHAR(50) NOT NULL UNIQUE' },
      { name: 'dias', type: 'INT NOT NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))" }
    ]
  },
  {
    name: 'tipos_amortizacion',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'nombre', type: 'NVARCHAR(80) NOT NULL UNIQUE' },
      { name: 'codigo', type: 'NVARCHAR(50) NOT NULL UNIQUE' },
      { name: 'descripcion', type: 'NVARCHAR(255) NULL' }
    ]
  },
  {
    name: 'clientes',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'tipo_documento_id', type: 'INT NOT NULL' },
      { name: 'numero_documento', type: 'NVARCHAR(30) NOT NULL UNIQUE' },
      { name: 'nombres', type: 'NVARCHAR(100) NOT NULL' },
      { name: 'apellidos', type: 'NVARCHAR(100) NOT NULL' },
      { name: 'nacionalidad_id', type: 'INT NOT NULL' },
      { name: 'fecha_nacimiento', type: 'DATE NOT NULL' },
      { name: 'estado_civil', type: 'NVARCHAR(30) NOT NULL' },
      { name: 'correo', type: 'NVARCHAR(100) NULL' },
      { name: 'direccion', type: 'NVARCHAR(255) NOT NULL' },
      { name: 'referencia_direccion', type: 'NVARCHAR(255) NULL' },
      { name: 'limite_credito', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'clasificacion', type: "NVARCHAR(20) DEFAULT 'B' CHECK (clasificacion IN ('A', 'B', 'C', 'Excelente', 'Bueno', 'Regular'))" },
      { name: 'id_garante', type: 'INT NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Inactivo'))" },
      { name: 'usuario_creacion', type: "NVARCHAR(50) DEFAULT 'admin'" },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ],
    fks: [
      'CONSTRAINT FK_clientes_tipo_doc FOREIGN KEY (tipo_documento_id) REFERENCES tipos_documento(id)',
      'CONSTRAINT FK_clientes_nacionalidad FOREIGN KEY (nacionalidad_id) REFERENCES nacionalidades(id)',
      'CONSTRAINT FK_clientes_garante FOREIGN KEY (id_garante) REFERENCES clientes(id)'
    ]
  },
  {
    name: 'clientes_telefonos',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'tipo', type: "NVARCHAR(20) NOT NULL CHECK (tipo IN ('celular', 'casa', 'trabajo'))" },
      { name: 'numero', type: 'NVARCHAR(30) NOT NULL' },
      { name: 'principal', type: 'TINYINT DEFAULT 0 CHECK (principal IN (0, 1))' }
    ],
    fks: [
      'CONSTRAINT FK_clientes_tel_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE'
    ]
  },
  {
    name: 'clientes_garantes',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'garante_id', type: 'INT NOT NULL' },
      { name: 'fecha_asignacion', type: 'DATETIME DEFAULT GETDATE()' }
    ],
    checks: [
      'CHECK (cliente_id != garante_id)'
    ],
    fks: [
      'CONSTRAINT FK_garantes_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE',
      'CONSTRAINT FK_garantes_garante FOREIGN KEY (garante_id) REFERENCES clientes(id)'
    ]
  },
  {
    name: 'clientes_familiares',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'tipo', type: "NVARCHAR(30) NOT NULL CHECK (tipo IN ('cercano', 'no convive'))" },
      { name: 'nombre', type: 'NVARCHAR(150) NOT NULL' },
      { name: 'parentesco', type: 'NVARCHAR(50) NOT NULL' },
      { name: 'telefono', type: 'NVARCHAR(30) NOT NULL' },
      { name: 'direccion', type: 'NVARCHAR(255) NULL' }
    ],
    fks: [
      'CONSTRAINT FK_clientes_fam_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE'
    ]
  },
  {
    name: 'clientes_laborales',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'empresa', type: 'NVARCHAR(150) NOT NULL' },
      { name: 'cargo_ocupacion', type: 'NVARCHAR(100) NOT NULL' },
      { name: 'tiempo_laborando', type: 'NVARCHAR(50) NOT NULL' },
      { name: 'sueldo', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'telefono_empresa', type: 'NVARCHAR(30) NULL' },
      { name: 'direccion_empresa', type: 'NVARCHAR(255) NULL' }
    ],
    fks: [
      'CONSTRAINT FK_clientes_lab_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE'
    ]
  },
  {
    name: 'clientes_referencias',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'nombre', type: 'NVARCHAR(150) NOT NULL' },
      { name: 'telefono', type: 'NVARCHAR(30) NOT NULL' }
    ],
    fks: [
      'CONSTRAINT FK_clientes_ref_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE'
    ]
  },
  {
    name: 'prestamos',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'numero', type: 'NVARCHAR(30) NOT NULL UNIQUE' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'tipo_prestamo_id', type: 'INT NOT NULL' },
      { name: 'monto', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'plazo', type: 'INT NOT NULL' },
      { name: 'tasa', type: 'DECIMAL(8,4) NOT NULL' },
      { name: 'tipo_plazo_id', type: 'INT NOT NULL' },
      { name: 'tipo_amortizacion_id', type: 'INT NOT NULL' },
      { name: 'incluye_sabado', type: 'TINYINT DEFAULT 0 CHECK (incluye_sabado IN (0, 1))' },
      { name: 'incluye_domingo', type: 'TINYINT DEFAULT 0 CHECK (incluye_domingo IN (0, 1))' },
      { name: 'tipo_mora', type: "NVARCHAR(20) NOT NULL CHECK (tipo_mora IN ('porcentaje', 'monto'))" },
      { name: 'valor_mora', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'seguro_tipo', type: "NVARCHAR(20) NOT NULL CHECK (seguro_tipo IN ('fijo', 'repartido'))" },
      { name: 'seguro_monto', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'gasto_cierre', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'gasto_cierre_financiado', type: 'TINYINT DEFAULT 0 CHECK (gasto_cierre_financiado IN (0, 1))' },
      { name: 'desembolso', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'fecha_apertura', type: 'DATE NOT NULL' },
      { name: 'fecha_primer_pago', type: 'DATE NOT NULL' },
      { name: 'capital_pendiente', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'balance_total', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Saldado', 'Renovado', 'Inactivo'))" },
      { name: 'usuario_creacion', type: "NVARCHAR(50) DEFAULT 'admin'" },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ],
    fks: [
      'CONSTRAINT FK_prestamos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id)',
      'CONSTRAINT FK_prestamos_tipo_prestamo FOREIGN KEY (tipo_prestamo_id) REFERENCES tipos_prestamo(id)',
      'CONSTRAINT FK_prestamos_tipo_plazo FOREIGN KEY (tipo_plazo_id) REFERENCES tipos_plazo(id)',
      'CONSTRAINT FK_prestamos_tipo_amort FOREIGN KEY (tipo_amortizacion_id) REFERENCES tipos_amortizacion(id)'
    ]
  },
  {
    name: 'prestamos_cuotas',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'prestamo_id', type: 'INT NOT NULL' },
      { name: 'numero_cuota', type: 'INT NOT NULL' },
      { name: 'fecha_pago', type: 'DATE NOT NULL' },
      { name: 'capital', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'interes', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'seguro', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'gasto_cierre', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'mora_acumulada', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'valor_cuota', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'capital_pagado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'interes_pagado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'seguro_pagado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'gasto_cierre_pagado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'mora_pagada', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'balance', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Pendiente' CHECK (estado IN ('Pendiente', 'Parcial', 'Pagada', 'Vencida'))" }
    ],
    fks: [
      'CONSTRAINT FK_cuotas_prestamo FOREIGN KEY (prestamo_id) REFERENCES prestamos(id) ON DELETE CASCADE'
    ]
  },
  {
    name: 'recibos_ingreso',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'numero', type: 'NVARCHAR(30) NOT NULL UNIQUE' },
      { name: 'prestamo_id', type: 'INT NOT NULL' },
      { name: 'fecha', type: 'DATETIME DEFAULT GETDATE()' },
      { name: 'tipo_pago', type: "NVARCHAR(30) NOT NULL CHECK (tipo_pago IN ('normal', 'abono_capital', 'solo_mora'))" },
      { name: 'monto_recibido', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'total_mora', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'total_interes', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'total_seguro', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'total_gasto_cierre', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'total_capital', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'balance_anterior', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'balance_posterior', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'formato_impreso', type: "NVARCHAR(20) DEFAULT 'POS80' CHECK (formato_impreso IN ('POS80', 'A4'))" },
      { name: 'metodo_pago', type: "NVARCHAR(50) DEFAULT 'Efectivo'" },
      { name: 'detalles_pago', type: 'NVARCHAR(255) NULL' },
      { name: 'estado', type: "NVARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo', 'Anulado'))" },
      { name: 'usuario_creacion', type: "NVARCHAR(50) DEFAULT 'admin'" },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ],
    fks: [
      'CONSTRAINT FK_recibos_prestamo FOREIGN KEY (prestamo_id) REFERENCES prestamos(id)'
    ]
  },
  {
    name: 'recibos_ingreso_detalle',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'recibo_id', type: 'INT NOT NULL' },
      { name: 'cuota_id', type: 'INT NOT NULL' },
      { name: 'mora_aplicada', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'interes_aplicado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'seguro_aplicado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'gasto_cierre_aplicado', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'capital_aplicado', type: 'DECIMAL(18,2) DEFAULT 0' }
    ],
    fks: [
      'CONSTRAINT FK_recibos_det_recibo FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id) ON DELETE CASCADE',
      'CONSTRAINT FK_recibos_det_cuota FOREIGN KEY (cuota_id) REFERENCES prestamos_cuotas(id)'
    ]
  },
  {
    name: 'renovaciones',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'cliente_id', type: 'INT NOT NULL' },
      { name: 'prestamo_nuevo_id', type: 'INT NOT NULL' },
      { name: 'fecha', type: 'DATETIME DEFAULT GETDATE()' },
      { name: 'total_saldo_cancelado', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'desembolso_final', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'usuario_creacion', type: "NVARCHAR(50) DEFAULT 'admin'" },
      { name: 'fecha_creacion', type: 'DATETIME DEFAULT GETDATE()' }
    ],
    fks: [
      'CONSTRAINT FK_renovaciones_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id)',
      'CONSTRAINT FK_renovaciones_prestamo_nuevo FOREIGN KEY (prestamo_nuevo_id) REFERENCES prestamos(id)'
    ]
  },
  {
    name: 'renovaciones_detalle',
    columns: [
      { name: 'id', type: 'INT IDENTITY(1,1) PRIMARY KEY' },
      { name: 'renovacion_id', type: 'INT NOT NULL' },
      { name: 'prestamo_anterior_id', type: 'INT NOT NULL' },
      { name: 'base_saldo', type: "NVARCHAR(30) NOT NULL CHECK (base_saldo IN ('capital_pendiente', 'balance_fecha', 'balance_general'))" },
      { name: 'monto_cancelado', type: 'DECIMAL(18,2) NOT NULL' },
      { name: 'descuento', type: 'DECIMAL(18,2) DEFAULT 0' },
      { name: 'recibo_id', type: 'INT NULL' }
    ],
    fks: [
      'CONSTRAINT FK_renov_det_renovacion FOREIGN KEY (renovacion_id) REFERENCES renovaciones(id) ON DELETE CASCADE',
      'CONSTRAINT FK_renov_det_prestamo_ant FOREIGN KEY (prestamo_anterior_id) REFERENCES prestamos(id)',
      'CONSTRAINT FK_renov_det_recibo FOREIGN KEY (recibo_id) REFERENCES recibos_ingreso(id)'
    ]
  }
];

let sql = `-- =========================================================================\n`;
sql += `-- PROYECTO: SISTEMA DE GESTIÓN DE PRÉSTAMOS PERSONALES (SGP - NEXO CRÉDITO)\n`;
sql += `-- MOTOR: MICROSOFT SQL SERVER 2017 / 2019 / 2022+ / AZURE SQL\n`;
sql += `-- SCRIPT DDL Y DML COMPLETO (ESQUEMA RELACIONAL Y DATOS SEMILLA)\n`;
sql += `-- FECHA: ${new Date().toISOString()}\n`;
sql += `-- =========================================================================\n\n`;

sql += `USE master;\nGO\n\n`;
sql += `-- 1. CREACIÓN DE LA BASE DE DATOS\n`;
sql += `IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'SistemaGestionPrestamos')\n`;
sql += `BEGIN\n`;
sql += `    CREATE DATABASE SistemaGestionPrestamos\n`;
sql += `    COLLATE Modern_Spanish_CI_AS;\n`;
sql += `    PRINT 'Base de datos SistemaGestionPrestamos creada exitosamente.';\n`;
sql += `END\nGO\n\n`;

sql += `USE SistemaGestionPrestamos;\nGO\n\n`;

sql += `-- 2. ELIMINACIÓN PREVIA DE TABLAS EN ORDEN DE DEPENDENCIAS (IDEMPOTENCIA)\n`;
const reverseTables = [...tableDefinitions].reverse();
for (const t of reverseTables) {
  sql += `IF OBJECT_ID('dbo.${t.name}', 'U') IS NOT NULL DROP TABLE dbo.${t.name};\n`;
}
sql += `GO\n\n`;

sql += `-- =========================================================================\n`;
sql += `-- 3. CREACIÓN DE TABLAS RELACIONALES, RESTRICCIONES Y LLAVES FORÁNEAS\n`;
sql += `-- =========================================================================\n\n`;

for (const t of tableDefinitions) {
  sql += `PRINT 'Creando tabla dbo.${t.name}...';\n`;
  sql += `CREATE TABLE dbo.${t.name} (\n`;
  const lines = t.columns.map(c => `    [${c.name}] ${c.type}`);
  if (t.checks) {
    lines.push(...t.checks.map(ck => `    ${ck}`));
  }
  if (t.fks) {
    lines.push(...t.fks.map(fk => `    ${fk}`));
  }
  sql += lines.join(',\n') + '\n);\nGO\n\n';
}

sql += `-- =========================================================================\n`;
sql += `-- 4. ÍNDICES DE ALTO RENDIMIENTO\n`;
sql += `-- =========================================================================\n\n`;
sql += `CREATE NONCLUSTERED INDEX IX_clientes_documento ON dbo.clientes(numero_documento);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_prestamos_cliente ON dbo.prestamos(cliente_id);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_prestamos_estado ON dbo.prestamos(estado);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_cuotas_prestamo ON dbo.prestamos_cuotas(prestamo_id);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_cuotas_estado ON dbo.prestamos_cuotas(estado);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_recibos_prestamo ON dbo.recibos_ingreso(prestamo_id);\n`;
sql += `CREATE NONCLUSTERED INDEX IX_renovaciones_cliente ON dbo.renovaciones(cliente_id);\n`;
sql += `GO\n\n`;

sql += `-- =========================================================================\n`;
sql += `-- 5. POBLACIÓN DE DATOS SEMILLA (DML - INSERCIÓN CON IDENTITY_INSERT)\n`;
sql += `-- =========================================================================\n\n`;

for (const t of tableDefinitions) {
  const rows = db.prepare(`SELECT * FROM ${t.name}`).all();
  if (rows.length === 0) continue;

  sql += `PRINT 'Insertando datos semilla en dbo.${t.name} (${rows.length} registros)...';\n`;
  sql += `SET IDENTITY_INSERT dbo.${t.name} ON;\n\n`;

  const colNames = Object.keys(rows[0]);
  const colList = colNames.map(c => `[${c}]`).join(', ');

  for (const r of rows) {
    const valList = colNames.map(c => {
      const v = r[c];
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'number') return v;
      // Escape single quotes for SQL Server
      const escaped = String(v).replace(/'/g, "''");
      return `N'${escaped}'`;
    }).join(', ');

    sql += `INSERT INTO dbo.${t.name} (${colList}) VALUES (${valList});\n`;
  }

  sql += `\nSET IDENTITY_INSERT dbo.${t.name} OFF;\nGO\n\n`;
}

sql += `-- =========================================================================\n`;
sql += `-- 6. VERIFICACIÓN FINAL DEL ESQUEMA Y TOTAL DE REGISTROS\n`;
sql += `-- =========================================================================\n`;
sql += `SELECT \n`;
sql += `    t.name AS [Tabla],\n`;
sql += `    p.rows AS [Total_Registros]\n`;
sql += `FROM sys.tables t\n`;
sql += `INNER JOIN sys.partitions p ON t.object_id = p.object_id AND p.index_id IN (0, 1)\n`;
sql += `ORDER BY t.name;\n`;
sql += `GO\n\n`;
sql += `PRINT '==================================================================';\n`;
sql += `PRINT ' BASE DE DATOS SQL SERVER GENERADA Y POBLADA CON ÉXITO (100%)    ';\n`;
sql += `PRINT '==================================================================';\n`;
sql += `GO\n`;

const outPath = path.resolve('database/schema_sqlserver.sql');
fs.writeFileSync(outPath, sql, 'utf8');

console.log(`Script T-SQL generado exitosamente en: ${outPath} (${(sql.length / 1024).toFixed(2)} KB)`);
