-- 001_initial_schema.sql
-- Modelo Entidad-Relación reproducible para WorkOut Black (Supabase PostgreSQL)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Sucursales
CREATE TABLE IF NOT EXISTS sucursales (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  ciudad TEXT NOT NULL DEFAULT 'Aguascalientes',
  direccion TEXT,
  telefono TEXT,
  activa BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Grupos Musculares (catálogo anatómico 3D)
CREATE TABLE IF NOT EXISTS musculos (
  id TEXT PRIMARY KEY,
  nombre TEXT UNIQUE NOT NULL,
  grupo_muscular TEXT NOT NULL,
  descripcion TEXT,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Máquinas (pertenecen a una sucursal)
CREATE TABLE IF NOT EXISTS maquinas (
  id TEXT PRIMARY KEY,
  sucursal_id TEXT REFERENCES sucursales(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  zona TEXT DEFAULT 'Zona General',
  musculos TEXT,
  descripcion TEXT,
  imagen_url TEXT,
  activa BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Ejercicios (relacionados a músculo y máquina opcional)
CREATE TABLE IF NOT EXISTS ejercicios (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  tipo_equipo TEXT NOT NULL DEFAULT 'maquina',
  maquina_id TEXT REFERENCES maquinas(id) ON DELETE SET NULL,
  musculo_id TEXT REFERENCES musculos(id) ON DELETE SET NULL,
  musculo TEXT NOT NULL,
  dificultad TEXT DEFAULT 'Principiante',
  series TEXT DEFAULT '4 series',
  repeticiones TEXT DEFAULT '10-12 reps',
  tiempo_descanso TEXT DEFAULT '90 seg',
  descripcion TEXT,
  imagen_url TEXT,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Usuarios / Atletas (1:1 con auth.users, N:1 con sucursales)
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  sucursal_id TEXT REFERENCES sucursales(id) ON DELETE SET NULL DEFAULT 'suc-001',
  nombre_usuario TEXT UNIQUE NOT NULL,
  correo TEXT,
  rol TEXT DEFAULT 'usuario',
  peso_kg NUMERIC(5,2) DEFAULT 70.0,
  estatura_cm INT DEFAULT 170,
  objetivo TEXT DEFAULT 'Hipertrofia & Fuerza',
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Rutinas Oficiales (públicas, sin requerir login)
CREATE TABLE IF NOT EXISTS rutinas_oficiales (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  etiqueta TEXT NOT NULL DEFAULT 'HIPERTROFIA',
  musculos TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  descripcion TEXT,
  ejercicios JSONB NOT NULL DEFAULT '[]'::jsonb,
  activa BOOLEAN DEFAULT TRUE,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Rutinas Personalizadas del Usuario (N:1 con usuarios)
CREATE TABLE IF NOT EXISTS rutinas_usuario (
  id TEXT PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  rutina_oficial_origen_id TEXT REFERENCES rutinas_oficiales(id) ON DELETE SET NULL,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  dias TEXT[] DEFAULT ARRAY['Lunes', 'Miércoles', 'Viernes'],
  ejercicios JSONB NOT NULL DEFAULT '[]'::jsonb,
  creado_en TIMESTAMPTZ DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Split Semanal del Usuario (N:1 con usuarios, opcionalmente ligado a rutina)
CREATE TABLE IF NOT EXISTS split_semanal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  dia TEXT NOT NULL,
  orden_dia SMALLINT NOT NULL,
  rutina_usuario_id TEXT REFERENCES rutinas_usuario(id) ON DELETE SET NULL,
  rutina_oficial_id TEXT REFERENCES rutinas_oficiales(id) ON DELETE SET NULL,
  es_descanso BOOLEAN NOT NULL DEFAULT FALSE,
  actualizado_en TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (usuario_id, dia)
);

-- 9. Progreso de Entrenamientos (N:1 con usuarios, historial para gráfica de racha)
CREATE TABLE IF NOT EXISTS progreso_entrenamientos (
  id TEXT PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  rutina_usuario_id TEXT REFERENCES rutinas_usuario(id) ON DELETE SET NULL,
  rutina_oficial_id TEXT REFERENCES rutinas_oficiales(id) ON DELETE SET NULL,
  nombre_sesion TEXT NOT NULL,
  fecha DATE NOT NULL DEFAULT CURRENT_DATE,
  duracion_min INT DEFAULT 45,
  volumen_kg NUMERIC(8,2) DEFAULT 0,
  ejercicios_completados INT DEFAULT 0,
  notas JSONB DEFAULT '[]'::jsonb,
  creado_en TIMESTAMPTZ DEFAULT NOW()
);

-- Índices de rendimiento sobre llaves foráneas y filtros principales
CREATE INDEX IF NOT EXISTS idx_maquinas_sucursal ON maquinas(sucursal_id);
CREATE INDEX IF NOT EXISTS idx_ejercicios_musculo ON ejercicios(musculo);
CREATE INDEX IF NOT EXISTS idx_ejercicios_musculo_id ON ejercicios(musculo_id);
CREATE INDEX IF NOT EXISTS idx_ejercicios_maquina_id ON ejercicios(maquina_id);
CREATE INDEX IF NOT EXISTS idx_rutinas_usuario_uid ON rutinas_usuario(usuario_id);
CREATE INDEX IF NOT EXISTS idx_split_semanal_uid ON split_semanal(usuario_id);
CREATE INDEX IF NOT EXISTS idx_progreso_uid_fecha ON progreso_entrenamientos(usuario_id, fecha DESC);

-- Trigger automático para crear perfil en public.usuarios al registrarse en auth.users
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.usuarios (id, nombre_usuario, correo, rol)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_usuario', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'rol', 'usuario')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
