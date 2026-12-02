-- Catálogos mínimos para una instalación limpia de producción.
INSERT INTO tipos_documento (id, nombre, mascara, longitud, estado) VALUES
(1, 'Cédula', '###-#######-#', 11, 'Activo'),
(2, 'RNC', '#-##-#####-#', 9, 'Activo'),
(3, 'Pasaporte', 'AAAAAAAAA', 9, 'Activo');

INSERT INTO nacionalidades (id, nombre) VALUES
(1, 'Dominicana'), (2, 'Española'), (3, 'Estadounidense'), (4, 'Venezolana'), (5, 'Colombiana');

INSERT INTO tipos_prestamo (id, nombre, descripcion, estado) VALUES
(1, 'Personal', 'Préstamo para consumo y gastos personales.', 'Activo'),
(2, 'Vehículo', 'Financiamiento vehicular.', 'Activo'),
(3, 'Comercial', 'Capital de trabajo para comercios.', 'Activo'),
(4, 'Hipotecario', 'Adquisición o remodelación de inmuebles.', 'Activo'),
(5, 'Consolidación', 'Unificación de deudas.', 'Activo');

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

INSERT INTO tipos_amortizacion (id, nombre, codigo, descripcion) VALUES
(1, 'Saldo Absoluto', 'absoluto', 'Capital e interés fijos en las cuotas.'),
(2, 'Saldo Insoluto', 'insoluto', 'Cuota constante sobre saldo pendiente.'),
(3, 'Saldo Fijo', 'fijo', 'Genera una cuota a la vez.');
