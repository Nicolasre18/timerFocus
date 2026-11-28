# Tasks

> Estado de esta sesión: implementación completa en código, con revisión independiente y correcciones aplicadas (pausas múltiples, cabeceras anti-caché, redirecciones internas, atribución de sesiones que cruzan medianoche y notificaciones degradadas). El esquema remoto de Supabase ya está aplicado y verificado por REST (tablas y RPCs presentes, RLS activo). Quedan tareas sin marcar porque la ejecución local con Docker no está disponible o faltan pruebas visuales/flujo autenticado. No se marca nada como verificado sin ejecutarlo.

## 1. Scaffolding y configuración

- [x] 1.1 Generar la app Next.js 16 con TypeScript, Tailwind CSS 4, App Router, `src/`, ESLint y alias `@/*`; verificar que `npm run build` termina sin errores.
- [x] 1.2 Añadir `@supabase/supabase-js`, `@supabase/ssr`, `vitest`, `@playwright/test`, `date-fns` y `date-fns-tz`; verificar que `npm run test` ejecuta una prueba trivial.
- [x] 1.3 Crear `.env.example`, `.gitignore`, `README.md` inicial e inicializar Git; verificar que no se versionan `.env.local`, `node_modules` ni `.next`.
- [x] 1.4 Definir los tokens de color y tipografía de la identidad en `globals.css`; verificar que la paleta coincide con `#15171A`, `#1C1F23`, `#E3A33C`, `#C46B45`, `#C4503C` y `#4F7F78`.

## 2. Supabase local y esquema

- [ ] 2.1 Crear `supabase/config.jsonc` con el puerto local y la confirmación de correo configurable; verificar que `npx supabase start` levanta el stack con Docker. **Bloqueado:** Docker Desktop no está accesible desde el entorno.
- [ ] 2.2 Escribir la migración de tablas `focus_settings`, `focus_sessions` y `focus_distractions` con claves, restricciones, índices y trigger de `updated_at`; verificar que `npx supabase db reset` aplica la migración sin errores. Migración escrita; sin ejecutar.
- [ ] 2.3 Añadir el índice único parcial que impide dos sesiones activas por usuario; verificar con una prueba SQL que el segundo intento falla con conflicto. Índice y prueba pgTAP escritos; sin ejecutar.
- [ ] 2.4 Activar RLS con políticas por `user_id`, conceder permisos a `authenticated` y publicar las dos tablas en Realtime; verificar con pgTAP que un usuario no ve ni modifica filas ajenas. Escrito; sin ejecutar.
- [ ] 2.5 Crear las funciones SQL de transición atómica (`focus_settle_expired`, `focus_start_session`, `focus_pause_session`, `focus_resume_session`, `focus_stop_session`, `focus_complete_session`, `focus_log_distraction`); verificar con pgTAP la aritmética de pausa y la idempotencia de la finalización. Escritas, con historial `pause_periods` para soportar pausas múltiples y prueba pgTAP dedicada; sin ejecutar por falta de Docker.
- [ ] 2.6 Generar `src/lib/database.types.ts` con `supabase gen types typescript`; verificar que `npx tsc --noEmit` reconoce las nuevas tablas. Se usa un tipado manual equivalente porque aún no hay proyecto remoto enlazado; `tsc` pasa.

## 3. Autenticación y rutas protegidas

- [ ] 3.1 Crear los clientes de Supabase para navegador y servidor, con `cookieOptions.domain` desde `NEXT_PUBLIC_COOKIE_DOMAIN`; verificar que las cookies usan el dominio configurado cuando la variable existe. Implementado; falta probar con la variable definida.
- [ ] 3.2 Implementar `proxy.ts` con refresco de sesión mediante `getClaims()` y copia de cookies y cabeceras de caché; verificar que una sesión válida no se pierde al navegar. Implementado; falta flujo autenticado.
- [ ] 3.3 Crear las páginas de registro, login, recuperación y restablecimiento con validación y mensajes en español; verificar el flujo completo con Playwright contra Supabase local. Páginas implementadas; E2E público pasa. Corregido el enlace de confirmación PKCE (`/auth/confirm?code=...`) con prueba unitaria de regresión. Diagnosticado el alta de cuentas: Supabase devuelve 429 `over_email_send_rate_limit` en el plan gratuito; ahora se muestra un mensaje accionable con prueba unitaria. Falta repetir el flujo real de correo cuando se levante el límite.
- [x] 3.4 Crear `auth/callback` y `auth/confirm`, y proteger las rutas privadas; verificar que una URL privada sin sesión redirige a `/login`.

## 4. Dominio puro y pruebas

- [x] 4.1 Implementar el cálculo de sesión (restante, pausa, finalización, asentamiento de vencidas) en `src/lib/domain/session.ts`; verificar con Vitest los casos de reloj, pausa y expiración.
- [x] 4.2 Implementar la agregación diaria con reparto por zona horaria y DST en `src/lib/domain/metrics.ts`; verificar con Vitest el cruce de medianoche y el día vacío.
- [x] 4.3 Implementar la generación de CSV y la validación de formularios en `src/lib/domain/csv.ts` y `validation.ts`; verificar con Vitest el escapado de comas y el rechazo de valores inválidos.
- [x] 4.4 Documentar las decisiones de arquitectura en `docs/adr/0001-stack-web-y-supabase.md` y `docs/adr/0002-tiempo-sesiones-y-recuperacion.md`; verificar que ambos ADRs registran alternativas rechazadas.

## 5. Temporizador y sesiones

- [ ] 5.1 Crear las Server Actions de sesión sobre las funciones SQL, con manejo de conflicto por sesión activa; verificar con Playwright que un segundo inicio se rechaza. Implementado; sin E2E autenticado.
- [ ] 5.2 Implementar `useActiveSession` con Realtime y restauración al cargar; verificar que un cambio en otra pestaña se refleja sin recargar. Implementado dentro de `FocusView`; sin prueba multisesión.
- [ ] 5.3 Construir la vista de enfoque con dial SVG, estados, controles y cuenta atrás en el título; verificar visualmente que la pausa congela el dial y que la pestaña oculta no pausa la sesión. Implementado; sin verificación visual.
- [ ] 5.4 Añadir avisos de fin de bloque con banner, Web Audio y Notificaciones del navegador con degradación; verificar que con el permiso denegado siguen funcionando el banner y el sonido. Implementado; sin verificación en navegador.

## 6. Registro de distracciones

- [ ] 6.1 Crear la Server Action de registro con validación de etiqueta y comprobación de sesión de enfoque activa; verificar que se rechazan etiquetas vacías, largas y registros fuera del enfoque. Implementado; validación unitaria parcial.
- [ ] 6.2 Añadir el diálogo "Me distraje" y la lista de la sesión en curso; verificar con Playwright que una etiqueta registrada aparece en la lista. Implementado; sin E2E autenticado.

## 7. Ajustes

- [ ] 7.1 Crear el formulario de ajustes con duraciones, sonido, inicio automático del descanso y zona horaria detectada; verificar que los valores se guardan y se recuperan tras cerrar sesión. Implementado; sin flujo autenticado.
- [ ] 7.2 Añadir el borrado de historial con confirmación y la acción de cerrar sesión; verificar que cancelar conserva los datos y que confirmar vacía el panel. Implementado; sin flujo autenticado.

## 8. Panel diario

- [ ] 8.1 Crear las consultas del panel por día local y rango de siete días; verificar con Vitest que los totales coinciden con las sesiones semilla. Agregación cubierta por Vitest; consulta HTTP pendiente de base local.
- [ ] 8.2 Construir los KPIs y la cinta del día con bloques de sesión y marcas de distracción; verificar visualmente con datos semilla. Implementado; sin verificación visual.
- [ ] 8.3 Construir la gráfica de tendencia de siete días en SVG; verificar que muestra los siete días locales incluido el actual. Implementado; lógica de días cubierta por Vitest, vista sin verificar.
- [ ] 8.4 Añadir el historial y el botón de exportación CSV; verificar que el fichero descargado contiene las columnas acordadas y que un día vacío no descarga nada. Implementado; CSV cubierto por Vitest, descarga sin E2E.

## 9. Acabado, verificación y entrega

- [ ] 9.1 Ajustar la navegación y los componentes a móvil, foco visible, contraste y `prefers-reduced-motion`; verificar en dos tamaños de viewport con Playwright. Implementado; E2E de desbordamiento móvil pasa, falta contraste/foco.
- [x] 9.2 Completar `README.md`, `.env.example` y la guía de despliegue en Vercel y Supabase; verificar que los comandos documentados se ejecutan tal como están escritos.
- [x] 9.3 Completar la sección 0 de `AGENTS.md` con stack, rutas y comandos reales; verificar que refleja los comandos de verificación usados.
- [ ] 9.4 Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run test`, `npx supabase test db`, `npm run build` y `npx playwright test`; verificar que todos pasan antes de dar por terminada la entrega. Pasan lint, tsc, test (19), build y E2E (4); `npx supabase test db` bloqueado porque Docker no está accesible.

## Workflow follow-up

- Revisión independiente ejecutada; corregidos los hallazgos críticos y de mayor riesgo que no cambian la arquitectura aprobada.
- Pendiente de decisión (requiere aprobación porque cambiaría el diseño ADR 0001): las RPCs son `security invoker` y conceden DML directo a `authenticated`, y aceptan `p_now` del cliente; un cliente puede saltarse las reglas de transición sobre sus propios datos. Mitigación actual: RLS por `user_id`, restricciones CHECK, triggers de propiedad/zona horaria y validación en Server Actions. Si se quiere autoridad total del servidor, pasar las RPCs a `security definer` con revoke de DML directo y reloj interno.
- Archivar el cambio con `openspec archive add-web-focus-timer` cuando la verificación con Supabase local y la revisión visual estén completas.
