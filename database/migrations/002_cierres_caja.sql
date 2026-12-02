CREATE TABLE IF NOT EXISTS cierres_caja (
  id SERIAL PRIMARY KEY,
  fecha_caja DATE NOT NULL,
  usuario_cajero TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'Cerrado' CHECK (estado IN ('Cerrado')),
  cantidad_recibos INTEGER NOT NULL CHECK (cantidad_recibos >= 0),
  total_recaudado NUMERIC(18, 2) NOT NULL CHECK (total_recaudado >= 0),
  total_capital NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_capital >= 0),
  total_interes NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_interes >= 0),
  total_seguro NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_seguro >= 0),
  total_mora NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_mora >= 0),
  total_gasto_cierre NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (total_gasto_cierre >= 0),
  efectivo_esperado NUMERIC(18, 2) NOT NULL CHECK (efectivo_esperado >= 0),
  transferencia_esperada NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (transferencia_esperada >= 0),
  cheque_esperado NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (cheque_esperado >= 0),
  tarjeta_esperada NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (tarjeta_esperada >= 0),
  otro_esperado NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (otro_esperado >= 0),
  efectivo_contado NUMERIC(18, 2) NOT NULL CHECK (efectivo_contado >= 0),
  diferencia_efectivo NUMERIC(18, 2) NOT NULL,
  observaciones TEXT,
  cerrado_por TEXT NOT NULL,
  cerrado_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (fecha_caja, usuario_cajero)
);

CREATE TABLE IF NOT EXISTS cierres_caja_denominaciones (
  cierre_id INTEGER NOT NULL REFERENCES cierres_caja(id),
  denominacion NUMERIC(8, 2) NOT NULL CHECK (denominacion > 0),
  cantidad INTEGER NOT NULL CHECK (cantidad >= 0),
  subtotal NUMERIC(18, 2) NOT NULL CHECK (subtotal >= 0),
  PRIMARY KEY (cierre_id, denominacion)
);

CREATE INDEX IF NOT EXISTS idx_cierres_caja_fecha_usuario
  ON cierres_caja(fecha_caja, usuario_cajero);
