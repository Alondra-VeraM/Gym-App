# Documentación de Actualizaciones — WorkOut Black (`gymvett`)

## 1. Coach IA con Gemini, Contexto Completo de BD y Respaldo Instantáneo
- **Archivos principales:**
  - `admin-web/backend/src/services/coach.service.ts`
  - `admin-web/backend/src/controllers/coach.controller.ts`
  - `admin-web/backend/src/routes/coach.routes.ts`
  - `workout-mobile-app/src/components/CoachModal.tsx`
  - `workout-mobile-app/src/App.tsx`
- **Funcionalidad:**
  - Botón flotante **`Coach IA`** accesible desde cualquier pantalla (*Inicio*, *Split Semanal*, *Mi Perfil*).
  - Cuando el usuario tiene sesión iniciada, el Coach lee su contexto real en Supabase respetando RLS:
    - Perfil (`usuarios`: nombre, peso, estatura, objetivo)
    - Rutinas guardadas (`rutinas_usuario`)
    - Organización semanal (`split_semanal`)
    - Historial de entrenamientos (`progreso_entrenamientos`)
    - Ejercicios favoritos (`ejercicios_favoritos`)
  - Las rutinas sugeridas por el Coach pueden guardarse directamente en **`Tus Rutinas`** con 1 clic (pidiendo inicio de sesión si es invitado).
- **Optimizaciones para estabilidad y ahorro de tokens:**
  1. **Catálogo local en JSON (`admin-web/backend/src/data/exercises.local.json`, 97 ejercicios):** Se lee directo de disco/RAM y se sincroniza en segundo plano con Supabase cada 6 horas.
  2. **Selección local + ajustes con IA (`maxOutputTokens: 450`):** El backend elige localmente los 4–5 ejercicios exactos del músculo solicitado (`0 tokens` de catálogo) y solo envía esa selección mínima a Gemini para redactar el consejo y ajustar series/repeticiones/descanso (~85–90% menos tokens).
  3. **Rate limit por usuario o IP:** Máximo 15 mensajes cada 10 minutos y 40 mensajes cada 24 horas (`HTTP 429` con aviso claro).
  4. **Respaldo instantáneo (`local-backup`):** Si Gemini (`gemini-3.5-flash-lite`, `gemini-flash-lite-latest`) o Groq están saturados o superan 6.5 s, responde al instante usando el catálogo local y los datos reales de la BD sin mostrar errores al usuario.

---

## 2. Envío de Rutinas por WhatsApp con Baileys
- **Archivos principales:**
  - `admin-web/backend/src/services/whatsapp.service.ts`
  - `admin-web/backend/src/controllers/whatsapp.controller.ts`
  - `admin-web/backend/src/routes/whatsapp.routes.ts`
  - `workout-mobile-app/src/modules/SplitModule.tsx`
  - `database/migrations/007_usuarios_telefono.sql`
- **Funcionalidad:**
  - Inicia sesión de WhatsApp Web vía `@whiskeysockets/baileys` guardando credenciales locales en `baileys_auth/` (ignorado en `.gitignore`).
  - Desde **`Tus Rutinas`**, el botón de WhatsApp abre un modal que muestra el **código QR** si aún no está vinculado y, una vez conectado, envía la rutina formateada directo al número del usuario (`POST /api/whatsapp/send-routine`).

---

## 3. Ejercicios Favoritos, Filtro por Músculo y Edición de Rutinas
- **Base de datos y backend:**
  - Nueva tabla `ejercicios_favoritos` (`database/migrations/006_ejercicios_favoritos.sql`) con RLS por `auth.uid() = usuario_id`.
  - Endpoints en `profile.routes.ts`: `GET /api/profile/favorites`, `POST /api/profile/favorites`, `DELETE /api/profile/favorites/:ejercicioId`.
- **Frontend (`SplitModule.tsx`, `RoutineCreatorModal.tsx`, `ExerciseDetailModule.tsx`):**
  - Botón **`Guardar en favoritos`** en el detalle de cada ejercicio.
  - Buscador **`Buscar ejercicios para añadir...`** con **flecha desplegable para filtrar por músculo** y botón **`⭐ Ver Favoritos`**.
  - Botón **`✏️ Editar`** en cada rutina de **`Tus Rutinas`** para modificar nombre, días y ejercicios directo en Supabase (`PUT /api/routines/mine/:id`).

---

## 4. Limpieza de Métricas en Split Semanal
- Se eliminaron **`Sesiones`** y **`Promedio` (`volumen_kg`)** de `SplitModule.tsx`, `profile.service.ts` y `001_initial_schema.sql`, dejando la migración `database/migrations/008_drop_volumen_kg.sql`.
- Se conserva intacta la gráfica de progreso y **`Días Racha`**.

---

## 5. Variables de Entorno Necesarias (no se suben a Git)
En `admin-web/backend/.env`:
```env
PORT=4000
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
GEMINI_API_KEY=...
```
*(Opcional: `GROQ_API_KEY=...` como proveedor secundario de IA).*
