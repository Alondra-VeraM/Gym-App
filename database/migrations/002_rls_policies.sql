-- 002_rls_policies.sql
-- Políticas RLS: lectura pública para catálogo y rutinas oficiales;
-- acceso privado por dueño (auth.uid()) para perfil, rutinas, split y progreso.

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE sucursales, musculos, maquinas, ejercicios, rutinas_oficiales TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE usuarios, rutinas_usuario, split_semanal, progreso_entrenamientos TO authenticated;

ALTER TABLE sucursales ENABLE ROW LEVEL SECURITY;
ALTER TABLE musculos ENABLE ROW LEVEL SECURITY;
ALTER TABLE maquinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ejercicios ENABLE ROW LEVEL SECURITY;
ALTER TABLE rutinas_oficiales ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE rutinas_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE split_semanal ENABLE ROW LEVEL SECURITY;
ALTER TABLE progreso_entrenamientos ENABLE ROW LEVEL SECURITY;

-- Catálogo público (sin login)
CREATE POLICY "Lectura publica sucursales" ON sucursales FOR SELECT USING (true);
CREATE POLICY "Lectura publica musculos" ON musculos FOR SELECT USING (true);
CREATE POLICY "Lectura publica maquinas" ON maquinas FOR SELECT USING (true);
CREATE POLICY "Lectura publica ejercicios" ON ejercicios FOR SELECT USING (true);
CREATE POLICY "Lectura publica rutinas oficiales" ON rutinas_oficiales FOR SELECT USING (activa = true);

-- Datos privados del atleta
CREATE POLICY "Usuario ve su perfil" ON usuarios
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Usuario edita su perfil" ON usuarios
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Usuario gestiona sus rutinas" ON rutinas_usuario
  FOR ALL USING (auth.uid() = usuario_id) WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuario gestiona su split semanal" ON split_semanal
  FOR ALL USING (auth.uid() = usuario_id) WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuario gestiona su progreso" ON progreso_entrenamientos
  FOR ALL USING (auth.uid() = usuario_id) WITH CHECK (auth.uid() = usuario_id);
