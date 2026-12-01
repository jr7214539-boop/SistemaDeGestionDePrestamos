-- El teléfono principal es único por persona; no se eliminan teléfonos ni clientes.
CREATE UNIQUE INDEX IF NOT EXISTS nc_telefono_principal_unico
  ON clientes_telefonos(cliente_id) WHERE principal = 1;
ALTER TABLE clientes ADD CONSTRAINT nc_garante_distinto
  CHECK (id_garante IS NULL OR id_garante <> id) NOT VALID;
ALTER TABLE clientes VALIDATE CONSTRAINT nc_garante_distinto;
