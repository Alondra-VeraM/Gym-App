-- 008_drop_volumen_kg.sql
-- Elimina la columna volumen_kg de progreso_entrenamientos (ya no se usa en Split Semanal).

ALTER TABLE progreso_entrenamientos
  DROP COLUMN IF EXISTS volumen_kg;
