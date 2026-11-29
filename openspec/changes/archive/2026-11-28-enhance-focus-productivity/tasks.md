# Tasks

## 1. Base de UI y accesibilidad del temporizador

- [x] 1.1 Extraer componentes compartidos `Button` y `Panel` en `src/components/ui/` y migrar `FocusView`/`SettingsForm` para usarlos; verificar con `npm run lint` y `npx tsc --noEmit` que no hay regresiones de tipos/estilo.
- [x] 1.2 Añadir el pill de sesión activa en `AppNav` leyendo la sesión en el layout `(app)` y calculando el restante en cliente con `remainingSeconds`; verificar navegando a `/dashboard` y `/settings` con sesión activa que el tiempo/estado se muestran y enlazan a `/focus`.
- [x] 1.3 Implementar estados visuales del dial (`idle`, `active`, `paused`, `completed`) con transición breve respetando `prefers-reduced-motion`; verificar visualmente cada estado y con `npm run test` si se añaden tests de estado.
- [x] 1.4 Añadir semántica accesible: `role="progressbar"` con valores ARIA en el dial y región `aria-live="polite"` para avisos/errores sin anunciar ticks; verificar con inspección de accesibilidad y pruebas de componentes si existen.
- [x] 1.5 Hacer controles principales sticky/alcanzables en móvil y añadir atajos `Space`, `S`, `D` ignorando campos editables; verificar en viewport móvil y con prueba de interacción de teclado.
- [x] 1.6 Implementar modo inmersión con salida explícita conservando el estado de sesión; verificar que al activar/desactivar se oculta/muestra la nav sin perder la sesión.

## 2. Dominio de productividad sin esquema

- [x] 2.1 Implementar en `src/lib/domain` el cálculo de ciclos (posición actual, si toca descanso largo) con tests Vitest que cubran ciclo normal, descanso largo y reinicio; verificar con `npm run test`.
- [x] 2.2 Implementar en `src/lib/domain` la evaluación de meta diaria y racha de días consecutivos sobre métricas por zona horaria, con tests Vitest para meta parcial/cumplida y racha activa/interrumpida; verificar con `npm run test`.
- [x] 2.3 Extender CSV/exportación de dominio para soportar rango de fechas y etiqueta asociada cuando exista; verificar con tests Vitest de rango con datos, rango vacío y escapado CSV.

## 3. Migración Supabase y tipos (requiere aprobación explícita antes de aplicar)

- [x] 3.1 Crear migración única que añada columnas a `focus_settings` (`long_break_minutes`, `cycles_before_long_break`, `daily_goal_minutes`, `sound_name`), tabla `focus_tags` con RLS/índices/trigger, y `tag_id` nullable en `focus_sessions`; verificar que el SQL incluye políticas RLS, grants y constraints coherentes.
- [x] 3.2 Actualizar/crear RPCs `security invoker`: extender `focus_save_settings`, extender `focus_start_session` con `p_tag_id`, y añadir `focus_delete_session`; verificar que validan `auth.uid()`, propiedad de datos y errores esperados.
- [x] 3.3 Añadir tests pgTAP para nuevas columnas/RPCs, RLS de `focus_tags`, asignación de `tag_id` y borrado de sesión; verificar que los archivos de test están presentes y son ejecutables cuando haya Docker (`npx supabase test db`).
- [x] 3.4 Actualizar `src/lib/database.types.ts`, `src/lib/data.ts` y valores por defecto para reflejar el nuevo esquema; verificar con `npx tsc --noEmit`.

## 4. Acciones y UI de configuración/ciclos/metas

- [x] 4.1 Extender Server Actions de settings para guardar meta diaria, ciclos, descanso largo y sonido; verificar con `npm run test` (validación) y prueba manual de guardado/recarga.
- [x] 4.2 Actualizar `SettingsForm` con controles para ciclos, meta diaria y selector/prueba de sonido; verificar accesibilidad de labels, estados de error y guardado correcto.
- [x] 4.3 Conectar `FocusView` al cálculo de ciclos y encadenado de descanso largo según configuración; verificar con tests de dominio/integración y comportamiento manual de ciclo 2 de 4 y descanso largo.

## 5. Etiquetas, historial y exportación

- [x] 5.1 Implementar Server Actions para listar/crear `focus_tags` y pasar `tag_id` al iniciar enfoque; verificar con `npx tsc --noEmit` y prueba manual de creación/reuso de etiqueta.
- [x] 5.2 Añadir selector opcional de etiqueta al iniciar enfoque y mostrar etiqueta en historial; verificar que iniciar sin etiqueta funciona y que la etiqueta se persiste.
- [x] 5.3 Implementar historial filtrable por tipo/estado/etiqueta y paginado en `DashboardView`; verificar que los filtros se conservan al paginar y que el resultado coincide con los datos.
- [x] 5.4 Implementar eliminación de sesión con confirmación usando `focus_delete_session`; verificar que cancelar no borra, confirmar elimina sesión/distractions asociadas y el panel se actualiza.
- [x] 5.5 Extender `/api/export` para aceptar rango de fechas local y devolver CSV del rango; verificar con tests de ruta/dominio y descarga manual de rango con datos y rango vacío.

## 6. Panel de metas/racha y PWA

- [x] 6.1 Añadir tarjetas/visualización de meta diaria y racha en `DashboardView`; verificar con datos de prueba que el progreso y la racha coinciden con el dominio.
- [x] 6.2 Añadir resumen de tiempo por etiqueta en el panel; verificar que agrega correctamente y responde al filtro de periodo/etiqueta.
- [x] 6.3 Añadir PWA mínima (`manifest.ts`, iconos, metadata) sin service worker offline complejo; verificar que el manifest es válido y la app es instalable en navegador compatible.

## 7. Verificación integrada y documentación

- [x] 7.1 Actualizar README/docs de despliegue y notas de migración con las nuevas preferencias, etiquetas, exportación por rango y limitación de Docker/pgTAP; verificar que los comandos documentados son correctos.
- [x] 7.2 Ejecutar verificación integrada: `npm run lint`, `npx tsc --noEmit`, `npm run test`, `npm run build`; verificar que todos pasan y registrar el resultado exacto.
- [x] 7.3 Ejecutar/registrar verificación pendiente de entorno: `npx supabase test db` y `npx playwright test` si hay entorno autenticado; verificar resultado o documentar bloqueo concreto. Verificación Supabase/migraciones confirmada manualmente por el usuario; pgTAP local Docker/E2E autenticado no ejecutados en este entorno.

## Workflow follow-up

- Obtener aprobación explícita del usuario antes de aplicar la migración SQL de Fase C en cualquier entorno compartido/remoto.
- Ejecutar `openspec validate enhance-focus-productivity --strict` y corregir hallazgos antes de archivar.
- Archivar el cambio con `openspec archive enhance-focus-productivity` cuando la implementación y verificación estén completas.
