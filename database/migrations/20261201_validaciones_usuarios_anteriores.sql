-- Los nombres históricos no deben bloquear login/foto/estado al actualizar otra columna.
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS nc_nombre_usuario;
CREATE OR REPLACE FUNCTION nc_validar_nombre_usuario() RETURNS trigger
LANGUAGE plpgsql AS $function$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.nombre IS NOT DISTINCT FROM OLD.nombre THEN
    RETURN NEW;
  END IF;
  IF NEW.nombre IS NULL OR NEW.nombre !~ '^[[:alpha:]][[:alpha:][:space:].''’-]*$' THEN
    RAISE EXCEPTION 'El nombre solo admite letras, espacios, tildes, puntos, guiones y apostrofos.'
      USING ERRCODE = '23514', CONSTRAINT = 'nc_nombre_usuario';
  END IF;
  RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS nc_nombre_usuario ON usuarios;
CREATE TRIGGER nc_nombre_usuario BEFORE INSERT OR UPDATE OF nombre ON usuarios
FOR EACH ROW EXECUTE FUNCTION nc_validar_nombre_usuario();
