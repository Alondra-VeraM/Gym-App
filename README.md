# GymApp

Plataforma de gestión de gimnasio y aplicación móvil de entrenamiento con anatomía 3D interactiva.

## Estructura del proyecto

- `admin-web/frontend/` — Panel administrativo modular (HTML, CSS, JS).
- `admin-web/backend/` — API REST en TypeScript + Express + Supabase.
- `workout-mobile-app/` — App para atletas (React + Vite + TypeScript + Three.js + Tailwind CSS + Capacitor 7).
- `database/` — Migraciones SQL reproducibles y pruebas de políticas RLS.

Lista de tecnologias usadas
1. App de Usuarios (workout-mobile-app/)
- React 18 (react, react-dom): librería principal para construir la interfaz y las pantallas.
- TypeScript 5.7: tipado estático para modelos de datos, rutinas, ejercicios y respuestas de API.
- Vite 6 (vite, @vitejs/plugin-react): servidor de desarrollo rápido y empaquetador de producción.
- Tailwind CSS v4 (tailwindcss, @tailwindcss/vite): framework de estilos utilitarios para el diseño oscuro y responsivo.
- Three.js + React Three Fiber + Drei (three, @react-three/fiber, @react-three/drei): motor 3D WebGL para cargar el modelo human-anatomy.glb, cámara 360° con OrbitControls, detección de toque con raycasting e iluminación de músculos por vértices.
- React Hook Form + Zod (react-hook-form, @hookform/resolvers, zod): validación en tiempo real de los formularios de login, registro y recuperación de contraseña.
- Lucide React (lucide-react): paquete de íconos vectoriales.
- Capacitor 7 (@capacitor/core, @capacitor/cli, @capacitor/android, @capacitor/app): capa para compilar la app web como aplicación Android en APK.
- SVG + localStorage: gráfica de progreso y racha de los últimos 7 días, y persistencia local del Split Semanal.

2. Backend / API (admin-web/backend/)
- Node.js + Express 4 (express, cors, dotenv): servidor REST y manejo de middlewares y rutas.
- TypeScript 5.7 + tsx: desarrollo con recarga automática usando tsx watch y compilación a JavaScript con tsc.
- Zod (zod): validación de reglas de entrada en controladores.
- Supabase JS (@supabase/supabase-js): comunicación con la base de datos y validación de sesiones y JWT.
- Node Test Runner (node:test): pruebas unitarias nativas de Node.js.

3. Panel Administrativo (admin-web/frontend/)
- HTML5 + CSS3 + JavaScript con ES Modules: arquitectura modular por pantallas, con app.js, api/client.js y la carpeta modules/.

4. Base de Datos, Autenticación y Correo
- Supabase con PostgreSQL 17: base de datos relacional con llaves foráneas, índices, funciones RPC como resolve_login_email y triggers como handle_new_auth_user.
- Row Level Security (RLS): seguridad a nivel de fila para separar el catálogo público de los datos privados por usuario usando auth.uid().
- Supabase Auth + Custom SMTP con Gmail en smtp.gmail.com: autenticación por usuario o correo y envío de correos de confirmación y recuperación desde tu propia cuenta de Gmail.
