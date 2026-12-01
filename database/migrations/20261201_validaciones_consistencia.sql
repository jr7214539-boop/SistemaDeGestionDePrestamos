-- Reglas adicionales compartidas con la captura; no verifican identidad en el padrón.
ALTER TABLE clientes ADD CONSTRAINT nc_documento_no_repetido
  CHECK (tipo_documento_id = 3 OR regexp_replace(numero_documento, '[^0-9]', '', 'g') !~ '^([0-9])\1+$') NOT VALID;
ALTER TABLE usuarios ADD CONSTRAINT nc_nombre_usuario
  CHECK (nombre ~ '^[[:alpha:]][[:alpha:][:space:].''’-]*$') NOT VALID;
DO $validation$
BEGIN
  BEGIN ALTER TABLE clientes VALIDATE CONSTRAINT nc_documento_no_repetido;
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN ALTER TABLE usuarios VALIDATE CONSTRAINT nc_nombre_usuario;
  EXCEPTION WHEN check_violation THEN NULL; END;
END $validation$;
