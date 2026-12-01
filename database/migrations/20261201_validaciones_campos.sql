-- Las reglas protegen inserciones y actualizaciones, sin reescribir datos históricos.
DO $migration$
DECLARE item RECORD;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('clientes', 'nc_documento', $$CASE tipo_documento_id WHEN 1 THEN numero_documento ~ '^(\d{11}|\d{3}-\d{7}-\d)$' WHEN 2 THEN numero_documento ~ '^(\d{9}|\d-\d{2}-\d{5}-\d|\d{11}|\d{3}-\d{7}-\d)$' WHEN 3 THEN numero_documento ~ '^[A-Za-z0-9][A-Za-z0-9-]{5,29}$' ELSE FALSE END$$),
    ('clientes', 'nc_nombres', $$length(btrim(nombres)) BETWEEN 1 AND 100 AND nombres ~ '^[[:alpha:]][[:alpha:][:space:].''’-]*$' AND length(btrim(apellidos)) BETWEEN 1 AND 100 AND apellidos ~ '^[[:alpha:]][[:alpha:][:space:].''’-]*$'$$),
    ('clientes', 'nc_nacimiento', $$fecha_nacimiento BETWEEN DATE '1900-01-01' AND CURRENT_DATE$$),
    ('clientes', 'nc_correo', $$correo IS NULL OR correo = '' OR (length(correo) <= 254 AND correo ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')$$),
    ('clientes', 'nc_direccion', $$length(btrim(direccion)) BETWEEN 1 AND 1000 AND length(coalesce(referencia_direccion,'')) <= 1000$$),
    ('clientes', 'nc_limite', $$limite_credito >= 0 AND limite_credito < 'Infinity'::numeric$$),
    ('clientes_telefonos', 'nc_telefono', $$numero ~ '^(809|829|849)-?[2-9][0-9]{2}-?[0-9]{4}$'$$),
    ('clientes_referencias', 'nc_referencia', $$length(btrim(nombre)) BETWEEN 1 AND 100 AND nombre ~ '^[[:alpha:]][[:alpha:][:space:].''’-]*$' AND telefono ~ '^(809|829|849)-?[2-9][0-9]{2}-?[0-9]{4}$'$$),
    ('clientes_familiares', 'nc_familiar', $$length(btrim(nombre)) BETWEEN 1 AND 100 AND length(btrim(parentesco)) BETWEEN 1 AND 100 AND telefono ~ '^(809|829|849)-?[2-9][0-9]{2}-?[0-9]{4}$' AND length(coalesce(direccion,'')) <= 1000$$),
    ('clientes_laborales', 'nc_laboral', $$length(btrim(empresa)) BETWEEN 1 AND 200 AND length(btrim(cargo_ocupacion)) BETWEEN 1 AND 200 AND length(btrim(tiempo_laborando)) BETWEEN 1 AND 200 AND sueldo >= 0 AND sueldo < 'Infinity'::numeric AND (telefono_empresa IS NULL OR telefono_empresa = '' OR telefono_empresa ~ '^(809|829|849)-?[2-9][0-9]{2}-?[0-9]{4}$') AND length(coalesce(direccion_empresa,'')) <= 1000$$),
    ('tipos_prestamo', 'nc_tipo_prestamo', $$length(btrim(nombre)) BETWEEN 1 AND 100 AND length(coalesce(descripcion,'')) <= 1000$$),
    ('usuarios', 'nc_usuario', $$length(btrim(nombre)) BETWEEN 1 AND 100 AND length(usuario) BETWEEN 1 AND 100 AND usuario ~ '^[[:alnum:]_.-]+$' AND (correo IS NULL OR correo = '' OR (length(correo) <= 254 AND correo ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))$$),
    ('prestamos', 'nc_parametros', $$monto > 0 AND monto < 'Infinity'::numeric AND plazo BETWEEN 1 AND 120 AND tasa BETWEEN 0 AND 100 AND seguro_monto >= 0 AND seguro_monto < 'Infinity'::numeric AND gasto_cierre >= 0 AND gasto_cierre < 'Infinity'::numeric AND valor_mora >= 0 AND valor_mora < 'Infinity'::numeric AND (tipo_mora <> 'porcentaje' OR valor_mora <= 100)$$),
    ('prestamos', 'nc_fechas', $$fecha_apertura >= DATE '1900-01-01' AND fecha_primer_pago >= fecha_apertura$$),
    ('recibos_ingreso', 'nc_cobro', $$monto_recibido > 0 AND monto_recibido < 'Infinity'::numeric AND fecha >= DATE '1900-01-01' AND length(coalesce(detalles_pago,'')) <= 1000$$)
  ) AS rules(table_name, constraint_name, expression)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = item.constraint_name AND conrelid = item.table_name::regclass) THEN
      EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I CHECK (%s) NOT VALID', item.table_name, item.constraint_name, item.expression);
    END IF;
    BEGIN
      EXECUTE format('ALTER TABLE %I VALIDATE CONSTRAINT %I', item.table_name, item.constraint_name);
    EXCEPTION WHEN check_violation THEN
      NULL; -- Se conservan los registros anteriores que requieren revisión manual.
    END;
  END LOOP;
END $migration$;
