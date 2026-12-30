-- 007_usuarios_telefono.sql
-- Agrega columna opcional de teléfono WhatsApp en usuarios.

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS telefono TEXT;
