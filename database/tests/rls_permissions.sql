-- rls_permissions.sql
-- Pruebas reproducibles de permisos RLS para GymVett

BEGIN;

-- 1. Simular usuario anónimo (invitado): debe poder leer rutinas oficiales, NO rutinas privadas
SET LOCAL ROLE anon;
SELECT count(*) AS rutinas_oficiales_visibles FROM rutinas_oficiales;
SELECT count(*) AS rutinas_usuario_visibles_anon FROM rutinas_usuario; -- Esperado: 0

-- 2. Simular usuario autenticado específico
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
SELECT count(*) AS mis_rutinas_visibles FROM rutinas_usuario WHERE usuario_id = auth.uid();

ROLLBACK;
