# Focus Timer (web)

Versión web del temporizador de enfoque y descanso: sesiones sincronizadas en la nube, distracciones registradas manualmente, panel diario y exportación CSV. Desplegable en Vercel con Supabase (Postgres, Auth y Realtime).

## Requisitos

- Node.js 24 o superior y npm.
- Docker para ejecutar Supabase en local.
- Cuenta de Supabase y cuenta de Vercel para el despliegue.

## Puesta en marcha local

```bash
npm install
cp .env.example .env.local
npx supabase start
npx supabase db reset
# Copia la API URL y la publishable key que muestra `supabase start` en .env.local
npm run dev
```

Abre `http://localhost:3000`. El registro abierto envía correos de confirmación; en local puedes confirmar desde el dashboard de Supabase Studio (http://localhost:54323) o usar el enlace que genere Inbucket.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` | Compilación de producción. |
| `npm run lint` | ESLint. |
| `npx tsc --noEmit` | Comprobación de tipos. |
| `npm run test` | Pruebas unitarias de dominio (Vitest). |
| `npm run test:db` | Pruebas pgTAP sobre la base local. |
| `npm run test:e2e` | Pruebas de navegación (Playwright). |
| `npx supabase db reset` | Recrea la base local aplicando migraciones y pruebas. |
| `openspec validate add-web-focus-timer --strict` | Valida los artefactos de cambio. |

## Estructura

- `src/app/`: rutas App Router, Server Actions y route handlers de autenticación/exportación.
- `src/components/`: interfaz (dial, panel, ajustes y formularios).
- `src/lib/domain/`: lógica pura de sesiones, métricas, CSV y validación.
- `src/lib/supabase/`: clientes SSR y de navegador; `src/proxy.ts` refresca la sesión.
- `supabase/migrations/`: esquema, RLS, RPCs y publicación Realtime.
- `supabase/tests/database/`: pruebas pgTAP.
- `tests/unit/` y `tests/e2e/`: Vitest y Playwright.
- `openspec/changes/add-web-focus-timer/`: propuesta, diseño, specs y tareas aprobadas.
- `docs/adr/`: decisiones de arquitectura.

## Variables de entorno

Copia `.env.example`. Nunca añadas la clave secreta de Supabase: todas las tablas están protegidas por RLS y la app solo usa la clave publicable.

## Despliegue

Consulta [`docs/deployment.md`](docs/deployment.md). Resumen: crear/enlazar el proyecto Supabase compartido, aplicar migraciones, configurar Site URL y redirect URLs, definir las variables en Vercel y desplegar.

## Novedades (enhance-focus-productivity)

- Ciclos con descanso largo configurable y encadenado automático.
- Meta diaria, racha y resumen por etiqueta en el panel.
- Etiquetas por sesión (`focus_tags`) asignables al iniciar enfoque.
- Historial filtrable/paginado, borrado de sesión con confirmación y export CSV por rango.
- PWA mínima (manifest + icono) y mejoras de accesibilidad/atajos/modo inmersión.

## Limitaciones conocidas

- El MVP no observa la ventana activa, no bloquea aplicaciones, no importa `focus.db` ni tiene SSO activo todavía.
- La cookie compartida para SSO requiere un dominio padre propio; en `*.vercel.app` la sesión no se comparte entre apps.
- Las notificaciones nativas dependen del soporte del navegador; siempre hay banner y sonido.
- En este entorno no se pudo ejecutar `npx supabase test db` por falta de Docker; los tests pgTAP del cambio están escritos para ejecutarse con Supabase local.

## Fuera de alcance

Seguimiento de ventana activa, bloqueo de apps, bandeja, atajo global, arranque con Windows, pausa por inactividad, reglas automáticas, importación de `focus.db`, offline completo, login con Google, borrado de cuenta y SSO activo mientras se usen dominios `*.vercel.app`.
