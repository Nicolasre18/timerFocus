# Design

## Context

La app ya implementa el ciclo base de sesiones, métricas diarias, distracciones, ajustes y auth sobre Next.js 16 + Supabase (`proposal.md` de `add-web-focus-timer`). El código actual concentra la vista de enfoque en `FocusView`, el panel en `DashboardView`, las acciones en `src/app/actions/session.ts` y las transiciones atómicas en RPCs SQL `security invoker`. No existen specs principales en `openspec/specs/`; las capacidades base viven como deltas en `add-web-focus-timer`. Ver `proposal.md` para la motivación.

Restricciones: mantener RLS por `user_id`, prefijo `focus_`, una sola sesión activa, tiempo derivado de marcas de servidor, y no introducir dependencias externas innecesarias. Docker local no está disponible en este entorno, por lo que las pruebas pgTAP se escribirán pero no se ejecutarán aquí.

## Goals / Non-Goals

**Goals:**
- Mejorar la UX del temporizador sin romper la semántica existente de sesión única y reloj de pared.
- Añadir productividad diaria (ciclos, meta, racha, etiquetas, historial gestionable) con cambios mínimos y coherentes.
- Agrupar los cambios de esquema en una sola migración aprobada, con RPCs atómicas y RLS.
- Mantener el dominio testeable en `src/lib/domain` y la UI accesible/móvil.

**Non-Goals:**
- PWA offline completa o sincronización offline.
- Refactor masivo de la arquitectura existente o cambio del modelo de auth/SSO.
- Sistema de etiquetas compartidas entre usuarios o jerarquías de proyectos.
- Ejecución de `supabase test db` en este entorno sin Docker.

## Decisions

### 1. Presencia del temporizador en layout server + cliente ligero
**Decisión:** El layout `(app)` leerá la sesión activa con una consulta server-side y pasará datos al `AppNav`/pill cliente. El pill calculará el restante con `remainingSeconds` del dominio; las mutaciones ya hacen `revalidatePath`, así que no se añade una suscripción Realtime adicional.
**Alternativa:** Realtime global en nav. Se rechaza por duplicar suscripciones/coste y complejidad cuando el refresco por acciones ya cubre el caso.

### 2. UI incremental con componentes compartidos
**Decisión:** Extraer `Button` y `Panel/Card` a `src/components/ui/` y migrar usos en Focus/Settings/Dashboard. El dial gana estados visuales por props; la transición de completado se anima con CSS/SVG breve y respeta `prefers-reduced-motion`.
**Alternativa:** Rediseño completo de páginas. Se rechaza por riesgo y alcance innecesario.

### 3. Accesibilidad y atajos como comportamiento de cliente
**Decisión:** El dial expondrá `role="progressbar"` con valores ARIA; avisos usarán una región `aria-live="polite"`. Los atajos (`Space`, `S`, `D`) se registrarán en `FocusView`, ignorando targets editables y evitando conflictos con botones enfocados.
**Alternativa:** Librería de atajos/accesibilidad. Se rechaza; APIs nativas son suficientes.

### 4. Ciclos derivados + configuración persistida
**Decisión:** El contador de ciclo se deriva de sesiones de enfoque completadas desde el último descanso largo completado (o inicio del día/ciclo), evitando estado frágil duplicado. La configuración (`long_break_minutes`, `cycles_before_long_break`) se guarda en `focus_settings`. El encadenado automático usa la configuración existente `auto_start_break` y el tipo de descanso calculado por el dominio.
**Alternativa:** Contador de ciclo persistido como estado mutable separado. Se rechaza por riesgo de desincronización con el historial real.

### 5. Meta y racha en dominio, persistencia mínima
**Decisión:** `daily_goal_minutes` se añade a `focus_settings`. El progreso diario usa la agregación existente de métricas por zona horaria. La racha se calcula en dominio sobre días locales evaluando si el enfoque del día alcanzó la meta; se muestra en dashboard sin tabla adicional.
**Alternativa:** Materializar racha en tabla. Se rechaza por complejidad y necesidad de backfill/mantenimiento.

### 6. Etiquetas con tabla propia
**Decisión:** Crear `focus_tags` (`id`, `user_id`, `name`, timestamps) con unicidad por usuario+nombre normalizado, RLS propia y publicación en Realtime solo si se necesita; inicialmente no. `focus_sessions` recibe `tag_id uuid null references focus_tags(id) on delete set null`. La selección de etiqueta ocurre al iniciar enfoque; se envía `p_tag_id` a `focus_start_session`.
**Alternativa:** Texto libre en sesión. Rechazada por el usuario: dificulta renombrar y genera variantes.

### 7. Historial gestionable mediante RPC dedicada
**Decisión:** Añadir `focus_delete_session(p_session_id uuid)` `security invoker` que borra solo sesiones del usuario; las distracciones se eliminan por FK cascade. El historial del dashboard se consulta con filtros/paginación y rango de exportación por query params.
**Alternativa:** Borrado directo por tabla desde cliente. Se rechaza: la RPC mantiene la regla de negocio y auditoría de errores coherente.

### 8. PWA mínima
**Decisión:** Añadir `manifest.ts` de App Router e iconos estáticos; sin service worker complejo. La app ya funciona online y el tiempo se recupera por servidor.
**Alternativa:** Service worker con caché offline. Se rechaza por complejidad y riesgo de servir estado obsoleto del temporizador.

## Risks / Trade-offs

- [Migración rompe tipos/RPCs] → Una sola migración, actualización atómica de `database.types.ts`, acciones y tests; verificar con `tsc`, `vitest` y `build`.
- [Ciclos mal calculados en bordes de día] → Definir el ciclo por historial de sesiones, no por calendario; cubrir con tests de dominio.
- [Atajos interfieren con accesibilidad] → Ignorar campos editables, no capturar con modificadores inesperados, documentar ayuda visual.
- [Racha costosa con mucho historial] → Limitar consulta a ventana razonable (p. ej. últimos 365 días) o calcular incrementalmente en cliente desde días agregados; evaluar tras implementar.
- [Docker ausente impide pgTAP] → Escribir/adaptar tests SQL y reportar bloqueo explícito en validación final.

## Migration Plan

1. **Aprobación explícita** antes de crear/aplicar migración SQL.
2. Crear migración `supabase/migrations/*_enhance_focus_productivity.sql` con: columnas nuevas en `focus_settings`, tabla `focus_tags`, `tag_id` en `focus_sessions`, checks/índices, RLS/policies, grants, y RPCs nuevas/actualizadas (`focus_save_settings`, `focus_start_session`, `focus_delete_session`).
3. Actualizar tipos TS y acciones server; mantener compatibilidad con valores por defecto.
4. Ejecutar `npx supabase db reset`/`db push` y `npx supabase test db` **solo cuando haya Docker/Supabase local disponible**. En este entorno: registrar bloqueo.
5. Rollback: revertir migración y código; si ya aplicada en remoto, usar migración de reversa manual coordinada (no incluida por defecto).

## Open Questions

- Ninguna que bloquee el plan: etiquetas serán tabla `focus_tags` y el cambio se documenta como OpenSpec antes de implementar, según decisión del usuario.