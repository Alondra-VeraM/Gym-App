-- 006_ejercicios_favoritos.sql
-- Tabla puente N:M entre usuarios y ejercicios para guardar favoritos.

CREATE TABLE IF NOT EXISTS ejercicios_favoritos (
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  ejercicio_id TEXT NOT NULL REFERENCES ejercicios(id) ON DELETE CASCADE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (usuario_id, ejercicio_id)
);

CREATE INDEX IF NOT EXISTS idx_ejercicios_favoritos_ejercicio
  ON ejercicios_favoritos(ejercicio_id);

GRANT SELECT, INSERT, DELETE ON TABLE ejercicios_favoritos TO authenticated;

ALTER TABLE ejercicios_favoritos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario gestiona sus ejercicios favoritos" ON ejercicios_favoritos;
CREATE POLICY "Usuario gestiona sus ejercicios favoritos" ON ejercicios_favoritos
  FOR ALL
  USING (auth.uid() = usuario_id)
  WITH CHECK (auth.uid() = usuario_id);
