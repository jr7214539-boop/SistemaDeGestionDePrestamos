-- Endurecimiento inicial para instalaciones existentes de Nexo Crédito.

ALTER TABLE prestamos_cuotas
  ADD COLUMN IF NOT EXISTS usuario_creacion TEXT NOT NULL DEFAULT 'admin',
  ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE recibos_ingreso_detalle
  ADD COLUMN IF NOT EXISTS usuario_creacion TEXT NOT NULL DEFAULT 'admin',
  ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE renovaciones_detalle
  ADD COLUMN IF NOT EXISTS usuario_creacion TEXT NOT NULL DEFAULT 'admin',
  ADD COLUMN IF NOT EXISTS fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE recibos_ingreso
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_recibos_idempotency_key
  ON recibos_ingreso(idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cuotas_prestamo_numero
  ON prestamos_cuotas(prestamo_id, numero_cuota);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clientes_limite_credito_no_negativo') THEN
    ALTER TABLE clientes ADD CONSTRAINT clientes_limite_credito_no_negativo CHECK (limite_credito >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'prestamos_valores_validos') THEN
    ALTER TABLE prestamos ADD CONSTRAINT prestamos_valores_validos CHECK (
      monto > 0 AND plazo > 0 AND tasa >= 0 AND valor_mora >= 0 AND seguro_monto >= 0
      AND gasto_cierre >= 0 AND desembolso >= 0 AND capital_pendiente >= 0 AND balance_total >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cuotas_valores_no_negativos') THEN
    ALTER TABLE prestamos_cuotas ADD CONSTRAINT cuotas_valores_no_negativos CHECK (
      numero_cuota > 0 AND capital >= 0 AND interes >= 0 AND seguro >= 0
      AND gasto_cierre >= 0 AND mora_acumulada >= 0 AND valor_cuota >= 0
      AND capital_pagado >= 0 AND interes_pagado >= 0 AND seguro_pagado >= 0
      AND gasto_cierre_pagado >= 0 AND mora_pagada >= 0 AND balance >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recibos_valores_validos') THEN
    ALTER TABLE recibos_ingreso ADD CONSTRAINT recibos_valores_validos CHECK (
      monto_recibido > 0 AND total_mora >= 0 AND total_interes >= 0 AND total_seguro >= 0
      AND total_gasto_cierre >= 0 AND total_capital >= 0
      AND balance_anterior >= 0 AND balance_posterior >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recibos_detalle_valores_no_negativos') THEN
    ALTER TABLE recibos_ingreso_detalle ADD CONSTRAINT recibos_detalle_valores_no_negativos CHECK (
      mora_aplicada >= 0 AND interes_aplicado >= 0 AND seguro_aplicado >= 0
      AND gasto_cierre_aplicado >= 0 AND capital_aplicado >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'renovaciones_valores_validos') THEN
    ALTER TABLE renovaciones ADD CONSTRAINT renovaciones_valores_validos CHECK (
      total_saldo_cancelado >= 0 AND desembolso_final >= 0
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'renovaciones_detalle_valores_no_negativos') THEN
    ALTER TABLE renovaciones_detalle ADD CONSTRAINT renovaciones_detalle_valores_no_negativos CHECK (
      monto_cancelado >= 0 AND descuento >= 0
    );
  END IF;
END $$;
