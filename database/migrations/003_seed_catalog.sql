-- 003_seed_catalog.sql
-- Datos iniciales del catálogo para WorkOut Black

INSERT INTO sucursales (id, nombre, ciudad, direccion, telefono, activa)
VALUES (
  'suc-001',
  'WorkOut Black - Sede Principal',
  'Aguascalientes',
  'Sede Principal',
  '449 299 8208',
  true
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO musculos (id, nombre, grupo_muscular, descripcion)
VALUES
  ('mus-pecho', 'Pecho', 'Tren Superior', 'Pectoral mayor y menor'),
  ('mus-espalda', 'Espalda', 'Tren Superior', 'Espalda media, romboides y erectores'),
  ('mus-dorsales', 'Dorsales', 'Tren Superior', 'Dorsal ancho lateral'),
  ('mus-trapecio', 'Trapecio', 'Tren Superior', 'Trapecio superior y medio'),
  ('mus-hombros', 'Hombros', 'Tren Superior', 'Deltoides anterior, lateral y posterior'),
  ('mus-biceps', 'Bíceps', 'Brazos', 'Bíceps braquial y braquial anterior'),
  ('mus-triceps', 'Tríceps', 'Brazos', 'Tríceps braquial (3 cabezas)'),
  ('mus-antebrazos', 'Antebrazos', 'Brazos', 'Flexores y extensores del antebrazo'),
  ('mus-abdomen', 'Abdomen', 'Core', 'Recto abdominal y oblicuos'),
  ('mus-gluteos', 'Glúteos', 'Tren Inferior', 'Glúteo mayor, medio y menor'),
  ('mus-aductores', 'Aductores', 'Tren Inferior', 'Aductores internos del muslo'),
  ('mus-abductores', 'Abductores', 'Tren Inferior', 'Abductores externos de cadera'),
  ('mus-cuadriceps', 'Cuádriceps', 'Tren Inferior', 'Cuádriceps femoral'),
  ('mus-femorales', 'Femorales', 'Tren Inferior', 'Isquiotibiales / femorales'),
  ('mus-pantorrillas', 'Pantorrillas', 'Tren Inferior', 'Gastrocnemio y sóleo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO maquinas (id, sucursal_id, nombre, zona, musculos, descripcion, activa)
VALUES
  ('maq-peck-deck', 'suc-001', 'Peck Deck Pro', 'Tren Superior', 'Pecho', 'Máquina de aperturas pectorales', true),
  ('maq-jalon', 'suc-001', 'Polea Alta Dorsal', 'Tren Superior', 'Espalda, Dorsales', 'Estación de jalón al pecho y remo', true),
  ('maq-prensa', 'suc-001', 'Prensa 45° Hammer', 'Tren Inferior', 'Cuádriceps, Glúteos', 'Prensa inclinada de carga por discos', true),
  ('maq-hip-thrust', 'suc-001', 'Hip Thrust Machine', 'Tren Inferior', 'Glúteos, Femorales', 'Máquina guiada para empuje de cadera', true),
  ('maq-curl-femoral', 'suc-001', 'Curl Femoral Tumbado', 'Tren Inferior', 'Femorales', 'Aislamiento para isquiotibiales', true),
  ('maq-abductor', 'suc-001', 'Aductor / Abductor Dual', 'Tren Inferior', 'Aductores, Abductores', 'Máquina dual de cadera', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO ejercicios (id, nombre, tipo_equipo, maquina_id, musculo_id, musculo, dificultad, series, repeticiones, tiempo_descanso, descripcion)
VALUES
  ('ex-pecho-1', 'Press de Banca Plano', 'peso_libre', NULL, 'mus-pecho', 'Pecho', 'Intermedio', '4 series', '8-10 reps', '90 seg', 'Ejercicio compuesto principal para pectoral mayor.'),
  ('ex-pecho-2', 'Aperturas en Máquina Peck Deck', 'maquina', 'maq-peck-deck', 'mus-pecho', 'Pecho', 'Principiante', '3 series', '12-15 reps', '60 seg', 'Aislamiento pectoral con tensión constante.'),
  ('ex-espalda-1', 'Jalón al Pecho en Polea', 'maquina', 'maq-jalon', 'mus-espalda', 'Espalda', 'Principiante', '4 series', '10-12 reps', '90 seg', 'Tracción vertical para amplitud de espalda.'),
  ('ex-dorsal-1', 'Remo en Polea Baja Unilateral', 'maquina', 'maq-jalon', 'mus-dorsales', 'Dorsales', 'Intermedio', '4 series', '10-12 reps', '75 seg', 'Enfoque en dorsal ancho lateral.'),
  ('ex-trapecio-1', 'Encogimientos con Mancuernas', 'peso_libre', NULL, 'mus-trapecio', 'Trapecio', 'Principiante', '4 series', '12-15 reps', '60 seg', 'Elevación escapular controlada para trapecio superior.'),
  ('ex-hombro-1', 'Press Militar con Mancuernas', 'peso_libre', NULL, 'mus-hombros', 'Hombros', 'Intermedio', '4 series', '10 reps', '90 seg', 'Desarrollo general de deltoides anterior y lateral.'),
  ('ex-hombro-2', 'Elevaciones Laterales', 'peso_libre', NULL, 'mus-hombros', 'Hombros', 'Principiante', '4 series', '12-15 reps', '60 seg', 'Aislamiento de deltoides lateral.'),
  ('ex-bicep-1', 'Curl de Bíceps en Barra Z', 'peso_libre', NULL, 'mus-biceps', 'Bíceps', 'Principiante', '3 series', '10-12 reps', '60 seg', 'Flexión de codo estricta para bíceps braquial.'),
  ('ex-tricep-1', 'Extensión de Tríceps en Polea', 'maquina', 'maq-jalon', 'mus-triceps', 'Tríceps', 'Principiante', '3 series', '12-15 reps', '60 seg', 'Extensión controlada con cuerda o barra.'),
  ('ex-antebrazo-1', 'Curl de Muñeca con Barra', 'peso_libre', NULL, 'mus-antebrazos', 'Antebrazos', 'Principiante', '3 series', '15 reps', '45 seg', 'Fortalecimiento de flexores del antebrazo.'),
  ('ex-abdomen-1', 'Crunch en Polea Alta', 'maquina', 'maq-jalon', 'mus-abdomen', 'Abdomen', 'Intermedio', '4 series', '15 reps', '60 seg', 'Flexión espinal con carga progresiva.'),
  ('ex-gluteo-1', 'Hip Thrust en Máquina', 'maquina', 'maq-hip-thrust', 'mus-gluteos', 'Glúteos', 'Intermedio', '4 series', '10-12 reps', '90 seg', 'Empuje de cadera enfocado en glúteo mayor.'),
  ('ex-aductor-1', 'Aducción de Cadera en Máquina', 'maquina', 'maq-abductor', 'mus-aductores', 'Aductores', 'Principiante', '3 series', '15 reps', '60 seg', 'Aislamiento de aductores internos.'),
  ('ex-abductor-1', 'Abducción de Cadera en Máquina', 'maquina', 'maq-abductor', 'mus-abductores', 'Abductores', 'Principiante', '3 series', '15 reps', '60 seg', 'Trabajo de glúteo medio y abductores.'),
  ('ex-cuad-1', 'Prensa de Piernas 45°', 'maquina', 'maq-prensa', 'mus-cuadriceps', 'Cuádriceps', 'Principiante', '4 series', '12 reps', '120 seg', 'Empuje compuesto de tren inferior.'),
  ('ex-femoral-1', 'Curl Femoral Tumbado', 'maquina', 'maq-curl-femoral', 'mus-femorales', 'Femorales', 'Principiante', '4 series', '12 reps', '75 seg', 'Aislamiento de isquiotibiales.'),
  ('ex-pant-1', 'Elevación de Talones en Prensa', 'maquina', 'maq-prensa', 'mus-pantorrillas', 'Pantorrillas', 'Principiante', '4 series', '15-20 reps', '60 seg', 'Extensión de tobillo con pausa abajo.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO rutinas_oficiales (id, nombre, etiqueta, musculos, descripcion, ejercicios, activa)
VALUES
  (
    'rut-wo-empuje',
    'Empuje',
    'HIPERTROFIA',
    ARRAY['Pecho', 'Hombros', 'Tríceps'],
    'Rutina oficial enfocada en pecho, hombro y tríceps.',
    '[
      {"ejercicioId":"ex-pecho-1","nombre":"Press de Banca Plano","series":"4 series","repeticiones":"8-10 reps","tiempoDescanso":"90 seg"},
      {"ejercicioId":"ex-pecho-2","nombre":"Aperturas en Máquina Peck Deck","series":"3 series","repeticiones":"12-15 reps","tiempoDescanso":"60 seg"},
      {"ejercicioId":"ex-hombro-1","nombre":"Press Militar con Mancuernas","series":"4 series","repeticiones":"10 reps","tiempoDescanso":"90 seg"},
      {"ejercicioId":"ex-hombro-2","nombre":"Elevaciones Laterales","series":"4 series","repeticiones":"12-15 reps","tiempoDescanso":"60 seg"},
      {"ejercicioId":"ex-tricep-1","nombre":"Extensión de Tríceps en Polea","series":"3 series","repeticiones":"12-15 reps","tiempoDescanso":"60 seg"}
    ]'::jsonb,
    true
  ),
  (
    'rut-wo-traccion',
    'Tracción',
    'HIPERTROFIA',
    ARRAY['Espalda', 'Dorsales', 'Trapecio', 'Bíceps', 'Antebrazos'],
    'Rutina oficial enfocada en espalda, dorsales, trapecio y bíceps.',
    '[
      {"ejercicioId":"ex-espalda-1","nombre":"Jalón al Pecho en Polea","series":"4 series","repeticiones":"10-12 reps","tiempoDescanso":"90 seg"},
      {"ejercicioId":"ex-dorsal-1","nombre":"Remo en Polea Baja Unilateral","series":"4 series","repeticiones":"10-12 reps","tiempoDescanso":"75 seg"},
      {"ejercicioId":"ex-trapecio-1","nombre":"Encogimientos con Mancuernas","series":"4 series","repeticiones":"12-15 reps","tiempoDescanso":"60 seg"},
      {"ejercicioId":"ex-bicep-1","nombre":"Curl de Bíceps en Barra Z","series":"3 series","repeticiones":"10-12 reps","tiempoDescanso":"60 seg"},
      {"ejercicioId":"ex-antebrazo-1","nombre":"Curl de Muñeca con Barra","series":"3 series","repeticiones":"15 reps","tiempoDescanso":"45 seg"}
    ]'::jsonb,
    true
  ),
  (
    'rut-wo-pierna',
    'Pierna',
    'TREN INFERIOR',
    ARRAY['Cuádriceps', 'Glúteos', 'Femorales', 'Aductores', 'Abductores', 'Pantorrillas'],
    'Rutina oficial completa para tren inferior.',
    '[
      {"ejercicioId":"ex-cuad-1","nombre":"Prensa de Piernas 45°","series":"4 series","repeticiones":"12 reps","tiempoDescanso":"120 seg"},
      {"ejercicioId":"ex-gluteo-1","nombre":"Hip Thrust en Máquina","series":"4 series","repeticiones":"10-12 reps","tiempoDescanso":"90 seg"},
      {"ejercicioId":"ex-femoral-1","nombre":"Curl Femoral Tumbado","series":"4 series","repeticiones":"12 reps","tiempoDescanso":"75 seg"},
      {"ejercicioId":"ex-aductor-1","nombre":"Aducción de Cadera en Máquina","series":"3 series","repeticiones":"15 reps","tiempoDescanso":"60 seg"},
      {"ejercicioId":"ex-pant-1","nombre":"Elevación de Talones en Prensa","series":"4 series","repeticiones":"15-20 reps","tiempoDescanso":"60 seg"}
    ]'::jsonb,
    true
  )
ON CONFLICT (id) DO NOTHING;
