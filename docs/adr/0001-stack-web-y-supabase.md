# ADR 0001: Stack web y Supabase

- Estado: Aceptado
- Fecha: 2026-11-28
- Contexto: versión web del temporizador de enfoque, desplegable en Vercel y preparada para compartir identidad con otro proyecto.

## Decisión

Usar Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 y `@supabase/ssr` sobre un único proyecto Supabase. Las lecturas se hacen en Server Components y las escrituras en Server Actions que invocan funciones SQL atómicas. La verificación de sesión en servidor usa `getClaims()`; nunca `getSession()`. Todas las tablas llevan prefijo `focus_` y RLS por `user_id`. El dominio vive en `src/lib/domain` sin dependencias de Supabase ni de React.

El mismo `auth.users` se compartirá con la otra aplicación. La cookie se configura mediante `NEXT_PUBLIC_COOKIE_DOMAIN` para habilitar SSO cuando ambas apps estén bajo un dominio padre común.

## Alternativas rechazadas

- **Vite SPA:** sin refresco de sesión en servidor ni protección centralizada de rutas.
- **Nuxt / SvelteKit:** menos coherencia con el stack previsto para el otro proyecto y con el despliegue en Vercel.
- **Proyectos Supabase separados con un IdP externo:** duplicaría identidades y no daría una sesión única real.
- **ORM adicional (Drizzle):** PostgREST y las RPCs ya cubren las necesidades; añadir una capa incrementaría el riesgo y el acoplamiento.

## Consecuencias

- Las migraciones y las funciones SQL son parte del contrato de la aplicación y deben versionarse juntas.
- La clave secreta de Supabase no se usa en la app; todo se apoya en RLS y en la clave publicable.
- Mientras se usen dominios `*.vercel.app`, el SSO no está activo; solo está preparado.
