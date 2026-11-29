# Proposal

## Why

Focus Timer ya cubre el ciclo básico de enfoque/descanso, pero la experiencia diaria sigue siendo mínima: el temporizador desaparece al salir de `/focus`, no hay ciclos Pomodoro completos, ni metas, rachas, etiquetas o corrección de historial. Estas carencias limitan el uso continuado y la utilidad del panel para entender en qué se invierte el tiempo.

## What Changes

- Añadir una presencia persistente del temporizador en la navegación de la app, con estado y tiempo restante visibles fuera de `/focus`.
- Mejorar la experiencia de la vista de enfoque: barra de acciones accesible en móvil, estados visuales claros del dial (activo, pausado, completado, inactivo), avisos accesibles y atajos de teclado.
- Añadir ciclos de trabajo con descanso corto/largo configurable y encadenado automático según la configuración.
- Añadir meta diaria de enfoque, racha de días consecutivos y una visualización de progreso en el panel.
- Añadir modo inmersión para ocultar la navegación durante un enfoque activo, con salida explícita.
- Mejorar el panel: historial filtrable y paginado, exportación CSV por rango de fechas, y métricas por etiqueta.
- Añadir etiquetas de sesión (`focus_tags`) asignables al iniciar un enfoque, con filtro y agregación en panel/exportación.
- Permitir corregir el historial eliminando sesiones registradas por error, con confirmación.
- Añadir preferencias persistidas: meta diaria, configuración de ciclos/descanso largo y sonido seleccionable con prueba.
- Añadir instalabilidad PWA (manifest e iconos).
- **Cambio de esquema**: nuevas columnas en `focus_settings`, nueva tabla `focus_tags`, FK nullable en `focus_sessions`, y nuevas RPCs para guardar ajustes extendidos y eliminar sesiones. Requiere migración Supabase y actualización de tipos.

## Capabilities

### New Capabilities

- `focus-ui-experience`: presencia persistente del temporizador, estados visuales del dial, accesibilidad de avisos/progreso, atajos de teclado, modo inmersión y barra de acciones móvil.
- `focus-cycles`: ciclos Pomodoro con descanso corto/largo, contador de ciclo y encadenado automático coherente con la configuración.
- `focus-goals-streaks`: meta diaria de minutos de enfoque, progreso visible y racha de días consecutivos en el panel.
- `session-tags`: etiquetas por usuario asignables a sesiones de enfoque, con filtrado y métricas por etiqueta.
- `session-history-management`: historial filtrable/paginado, exportación CSV por rango y eliminación de sesiones con confirmación.

### Modified Capabilities

- None. No existen specs principales en `openspec/specs/`; las capacidades base están definidas como deltas en `openspec/changes/add-web-focus-timer/specs/`. Este cambio añade nuevas capacidades y extiende el comportamiento mediante nuevas deltas sin modificar archivos de spec principal.

## Impact

- **UI**: `src/app/(app)/layout.tsx`, `src/components/AppNav.tsx`, `src/components/focus/FocusView.tsx`, `src/components/focus/Dial.tsx`, `src/components/dashboard/DashboardView.tsx`, `src/components/settings/SettingsForm.tsx`, nuevos componentes en `src/components/ui/`.
- **Dominio/datos**: `src/lib/domain/*`, `src/lib/data.ts`, `src/lib/database.types.ts`, Server Actions en `src/app/actions/session.ts`, ruta `src/app/api/export/route.ts`.
- **Supabase**: nueva migración en `supabase/migrations/`, nuevas RPCs SQL `security invoker` con RLS, tests pgTAP en `supabase/tests/database/`.
- **PWA**: `src/app/manifest.ts` e iconos en `public/`.
- **Dependencias**: no se prevén dependencias externas nuevas; se priorizan APIs web y SVG/CSS existentes.
- **Riesgos**: la migración requiere aprobación explícita antes de aplicarse; Docker local no está disponible en este entorno, por lo que `npx supabase test db` quedará bloqueado y se reportará como limitación.