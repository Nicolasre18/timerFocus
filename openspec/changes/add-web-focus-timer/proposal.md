# Proposal

## Why

La aplicación `focusTimer` existente es de escritorio, guarda los datos solo en el equipo y no puede usarse desde otros dispositivos. Necesitamos una versión web accesible desde cualquier navegador, con cuentas de usuario, desplegada en Vercel y con Supabase como base de datos y proveedor de identidad, que sirva además de base para un SSO compartido con otro proyecto.

## What Changes

- Crear una aplicación web de enfoque/descanso con temporizador por reloj real, pausa y reanudación manual, detención, duraciones configurables e inicio automático opcional del descanso.
- Sustituir el seguimiento de la ventana activa y el bloqueo de aplicaciones por un registro manual de distracciones con etiqueta libre.
- Mantener una única sesión activa por usuario, sincronizada entre pestañas y dispositivos mediante Supabase Realtime, y restaurarla al recargar o volver.
- Añadir autenticación con email y contraseña, registro abierto, confirmación de correo y recuperación de contraseña.
- Mostrar un panel diario con métricas de sesión, cinta del día, tendencia de siete días, historial y exportación CSV.
- Añadir ajustes por usuario (duraciones, sonido, inicio automático del descanso y zona horaria), con borrado de historial.
- Conservar la identidad visual oscura, el dial y la cinta del día de la aplicación original, adaptados a web y móvil.
- Avisar del final de los bloques con banner, sonido, notificación del navegador y cuenta atrás en el título de la pestaña.
- Compartir el mismo proyecto Supabase con otro proyecto para habilitar SSO en el futuro mediante una cookie de sesión común.

Todo el comportamiento es nuevo; no hay compatibilidad que romper porque el repositorio no contiene código previo.

## Capabilities

### New Capabilities

- `focus-sessions`: ciclo de vida de bloques de enfoque y descanso, reloj de pared, una sola sesión activa, finalización, sincronización y recuperación.
- `daily-metrics`: agregación por día local, cinta del día, tendencia semanal, historial y exportación CSV.
- `distraction-log`: registro manual de distracciones durante el enfoque y su visualización en el panel.
- `user-settings`: preferencias por usuario, validación, zona horaria y borrado de historial.
- `web-auth`: cuentas, sesión web, rutas protegidas, aislamiento de datos y preparación para SSO.

### Modified Capabilities

Ninguna; el repositorio no contiene especificaciones vigentes previas.

## Impact

- Proyecto nuevo en `D:\projects\timerFocus`: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 y supabase-js/@supabase/ssr.
- Supabase Postgres con migraciones versionadas, Row Level Security, Realtime y funciones SQL para transiciones atómicas.
- Despliegue en Vercel con variables de entorno públicas para Supabase; sin clave secreta en la aplicación.
- Tablas con prefijo `focus_` para convivir en el mismo proyecto Supabase con otra aplicación.
- Fuera de alcance: seguimiento de ventana activa, bloqueo de aplicaciones, bandeja, atajo global, arranque con Windows, pausa por inactividad, reglas automáticas, importación de `focus.db` y SSO activo hasta disponer de dominio propio.
