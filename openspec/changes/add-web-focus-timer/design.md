# Design

## Context

El repositorio solo contiene `AGENTS.md` y la configuración inicial de OpenSpec. La aplicación de referencia (`D:\projects\focusTimer`) es una app WPF de Windows con dominio bien separado: sesiones, agregación diaria y reglas. Sus capacidades nativas (ventana en primer plano, minimizar/cerrar procesos, bandeja, atajo global) no existen en un navegador, por lo que el diseño conserva la semántica de sesiones y métricas pero sustituye la observación automática por un registro manual. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Mantener la lógica de sesiones y métricas como código puro y testeable, separado del framework.
- Garantizar una sola sesión activa por usuario incluso con varias pestañas o dispositivos.
- Aislar los datos de cada usuario mediante RLS en la base de datos, sin depender solo de la UI.
- Preparar un único `auth.users` compartido y una cookie configurable para SSO futuro.
- Conservar la identidad visual del original con componentes SVG propios, sin librería de gráficas.

**Non-Goals:**

- Emular integración de escritorio desde el navegador.
- Implementar OAuth, PWA/offline, borrado de cuenta ni importación del historial local.
- Activar SSO entre aplicaciones mientras se usen dominios `*.vercel.app`.

## Decisions

### Next.js 16 con App Router y `@supabase/ssr`

Se elige Next.js 16 por ser el objetivo nativo de Vercel y por integrar `@supabase/ssr` con `proxy.ts` (nuevo nombre de `middleware.ts` en la v16). La verificación de identidad en servidor usa `getClaims()`, nunca `getSession()`, para no confiar en una cookie falsificable. Server Components y Server Actions manejan lecturas y escrituras; los Client Components solo gestionan el temporizador, Realtime y notificaciones.

Alternativas rechazadas: Vite SPA (sin refresco de sesión en servidor ni protección centralizada) y SvelteKit/Nuxt (menos coherencia con el stack que se usará en el otro proyecto).

### Un único proyecto Supabase compartido

Ambas aplicaciones usarán el mismo proyecto Supabase, por lo que comparten `auth.users`. Las tablas de este producto usan el prefijo `focus_` en `public` para evitar colisiones sin exigir exponer esquemas adicionales en PostgREST. El nombre de dominio de la cookie se lee de `NEXT_PUBLIC_COOKIE_DOMAIN`; cuando las apps estén bajo un mismo dominio padre, configurar `.midominio.com` habilita la sesión compartida sin cambios de código.

Alternativas rechazadas: proyectos Supabase separados con un IdP externo (identidades duplicadas) e intercambio de tokens a medida (coste y riesgo de seguridad).

### RLS y transiciones atómicas en Postgres

Las tres tablas tienen RLS con `user_id = auth.uid()` para todas las operaciones. Las transiciones de sesión se exponen como funciones SQL `security invoker` que usan `now()` del servidor: `focus_start_session`, `focus_pause_session`, `focus_resume_session`, `focus_stop_session`, `focus_complete_session`, `focus_settle_expired` y `focus_log_distraction`. Un índice único parcial impide dos sesiones activas por usuario.

Alternativa rechazada: leer, calcular y escribir la sesión desde una Server Action. Dos pestañas podrían calcular sobre el mismo estado y corromper `paused_seconds`.

### Semántica del temporizador

El tiempo restante se deriva de marcas de tiempo, no de un contador: `planned_seconds - (ahora - started_at - paused_seconds)`. En pausa, el instante de referencia es `paused_at`. No hay pausa automática porque el navegador no puede observar la actividad del sistema; pausar al ocultar la pestaña castigaría a quien trabaja en otra ventana. Al cargar, `focus_settle_expired` marca como completadas las sesiones vencidas y se restaura la activa.

Alternativas rechazadas: contador local en `setInterval` (se desincroniza en segundo plano) y marcar como interrumpida al recargar (rompe el uso normal en web).

### Realtime y cálculo localizado

La UI se suscribe a `focus_sessions` y `focus_distractions` filtradas por `user_id` y refresca su estado ante cualquier evento. En caso de conflicto (0 filas actualizadas), se vuelve a leer el estado real. El cálculo de métricas y CSV vive en `src/lib/domain`, sin acceso a Supabase, para poder probarse con datos fijos.

### Identidad visual y avisos

Tokens CSS con la paleta del original: grafito `#15171A`, superficie `#1C1F23`, ámbar `#E3A33C`, cobre `#C46B45`, alerta `#C4503C` y teal `#4F7F78`. Tipografía display condensada (Barlow Condensed) como sustituto web de Bahnschrift y cuerpo IBM Plex Sans. El dial, la cinta y la tendencia se dibujan con SVG. Los avisos usan Web Audio para el sonido y la API de Notificaciones con degradación a banner.

## Risks / Trade-offs

- [Deriva de reloj del cliente] → las transiciones usan `now()` del servidor y la UI recalcula al recuperar el foco; la diferencia admitida es de segundos.
- [Notificaciones en móvil] → Chrome móvil exige service worker; se garantizan banner y sonido, y se documenta la limitación de notificación nativa.
- [Supabase free tier] → envío de correo limitado y pausa del proyecto por inactividad; se documenta en la guía de despliegue.
- [Convivencia con otra app] → prefijo `focus_` y RLS por tabla; cualquier cambio de esquema global debe coordinarse.
- [SSO inactivo con vercel.app] → se documenta que la sesión compartida requiere dominio propio; la base y el `auth.users` ya son comunes.

## Migration Plan

No hay datos previos que migrar: el MVP no importa `focus.db`. Para desplegar: crear/enlazar el proyecto Supabase compartido, ejecutar `npx supabase db push`, configurar Site URL y redirect URLs, definir las variables de entorno en Vercel y verificar registro, sesión, panel y CSV. Rollback: revertir el commit y, si ya se aplicaron migraciones, restaurar el esquema desde la migración anterior con `supabase db reset` en local o un down manual en remoto.

## Open Questions

- ¿Qué dominio propio se usará para activar la cookie compartida de SSO? No afecta al MVP ni a los specs; solo a la configuración futura de `NEXT_PUBLIC_COOKIE_DOMAIN`.
- ¿Se conservará el nombre comercial “Focus Timer” o se renombrará el producto? No afecta a la estructura ni a las capacidades.
