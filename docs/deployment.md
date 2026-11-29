# Guía de despliegue

Esta guía describe los pasos que debes ejecutar con tus propias credenciales. El repositorio no contiene secretos.

## 1. Supabase

1. Crea (o reutiliza) el proyecto Supabase que se compartirá con la otra aplicación.
2. En `Authentication → Providers`, mantén **Email** activado. Decide si la confirmación de correo es obligatoria (recomendado) y configura la plantilla de confirmación. La app acepta tanto el enlace PKCE que llega a `/auth/confirm?code=...` como la plantilla explícita `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`.
3. En `Authentication → URL Configuration`, añade como Site URL y redirect URLs:
   - `http://localhost:3000/**` (desarrollo)
   - `https://<tu-proyecto>.vercel.app/**` (producción)
   - `https://<tu-proyecto>.vercel.app/auth/confirm`
   - `https://<tu-proyecto>.vercel.app/update-password`
4. Enlaza el proyecto local e aplica las migraciones:

   ```bash
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

5. Comprueba en `Database → Tables` que existen `focus_settings`, `focus_sessions`, `focus_distractions` y `focus_tags`, con RLS activo. Comprueba en `Database → Publications` que `supabase_realtime` incluye `focus_sessions`, `focus_distractions` y `focus_tags`. Verifica también las RPCs nuevas (`focus_delete_session`, `focus_save_settings` extendida, `focus_start_session` con `p_tag_id`).
6. Copia la **Project URL** y la **publishable key** (`sb_publishable_...`) desde `Project Settings → API Keys`.

> Las tablas usan prefijo `focus_` y comparten `auth.users` con la otra app. No actives esquemas adicionales en PostgREST sin coordinar ambos proyectos.

## 2. Vercel

1. Importa el repositorio en Vercel con framework preset **Next.js**.
2. Define las variables de entorno:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL de Supabase. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave `sb_publishable_...`. |
   | `NEXT_PUBLIC_SITE_URL` | `https://<tu-proyecto>.vercel.app` (sin barra final). |
   | `NEXT_PUBLIC_COOKIE_DOMAIN` | Vacío mientras uses `*.vercel.app`. |

3. Despliega. No hace falta configurar comandos de build: Vercel usa `npm run build`.
4. Abre la URL desplegada, registra una cuenta, confirma el correo y comprueba: inicio/pausa/detención, registro de distracción, etiquetas, panel, tendencia, exportación CSV por rango, meta/racha y borrado de sesión.

## 3. Verificación antes de desplegar

```bash
npm run lint
npx tsc --noEmit
npm run test
npx supabase db reset
npm run test:db
npm run build
npx playwright test
openspec validate add-web-focus-timer --strict
openspec validate enhance-focus-productivity --strict
```

> Nota: en entornos sin Docker, `npx supabase test db` quedará bloqueado; documenta el bloqueo y ejecuta el resto de checks.

## 4. SSO futuro

Cuando ambas aplicaciones estén bajo un mismo dominio padre (por ejemplo, `focus.tudominio.com` y `otra.tudominio.com`):

1. Configura el mismo dominio de autenticación en Supabase.
2. Define `NEXT_PUBLIC_COOKIE_DOMAIN=.tudominio.com` en ambas apps.
3. Usa el mismo `NEXT_PUBLIC_SITE_URL` canónico y añade ambos hosts a las redirect URLs.

No hay que cambiar código: `@supabase/ssr` emite la cookie con el dominio configurado. Con dominios `*.vercel.app` no existe dominio padre común, así que la sesión no se comparte todavía.

## Limitaciones

- El plan gratuito de Supabase pausa proyectos inactivos y limita el envío de correo. Si aparece `over_email_send_rate_limit` (HTTP 429) al registrar, espera unos minutos o configura un proveedor SMTP propio en `Authentication → Settings → SMTP Settings`.
- Las notificaciones nativas en Chrome móvil requieren service worker; en esta versión se garantizan banner y sonido, y se documenta esa limitación.
- No hay importación del historial local de la app de escritorio.
