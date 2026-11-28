# ADR 0002: Tiempo de sesiones y recuperación

- Estado: Aceptado
- Fecha: 2026-11-28
- Contexto: el navegador puede ralentizar temporizadores en segundo plano y la persona puede recargar, cambiar de pestaña o abrir otro dispositivo durante un bloque.

## Decisión

El tiempo restante se deriva del reloj: `planned_seconds − (ahora − started_at − paused_seconds − pausa_en_curso)`. En pausa se congela el instante de referencia en `paused_at`; al reanudar se acumula el tramo en `paused_seconds` y se guarda `resumed_at` para repartir correctamente el tiempo por día local. Las transiciones se ejecutan en Funciones SQL con `now()` del servidor, de modo que dos pestañas no puedan duplicar el tiempo pausado. Existe un índice único parcial que garantiza una sola sesión activa o pausada por usuario.

No hay pausa automática: ocultar la pestaña no pausa la sesión. Al cargar, `focus_settle_expired` marca como completadas las sesiones que vencieron mientras la persona estaba fuera y, si procede, inicia el descanso automático.

## Alternativas rechazadas

- **Contador local con `setInterval`:** se desincroniza en segundo plano y no sobrevive a una recarga.
- **Marcar como interrumpida al recargar:** castigaría el uso normal en web y perdería sesiones válidas.
- **Pausar al ocultar la pestaña:** la persona suele trabajar en otra ventana; el navegador no puede distinguir inactividad de trabajo en otra aplicación.

## Consecuencias

- La UI recalcula al volver al primer plano y se suscribe a Realtime para reflejar cambios de otros dispositivos.
- El servidor es la autoridad del reloj; se admite una diferencia de segundos por deriva del cliente.
- Las pruebas de dominio y pgTAP usan instantes fijos para verificar pausa, reanudación y vencimiento.
