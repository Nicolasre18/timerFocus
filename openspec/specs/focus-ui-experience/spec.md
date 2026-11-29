# focus-ui-experience Specification

## Purpose

Mejora la experiencia de la vista de enfoque para que el temporizador sea visible, accesible y controlable desde cualquier parte de la app.

## Requirements

### Requirement: Temporizador persistente en la navegación
El sistema SHALL mostrar en la navegación de la app el estado y el tiempo restante de la sesión activa, visible fuera de `/focus`.

#### Scenario: Sesión activa en otra ruta
- **WHEN** la persona navega a `/dashboard` o `/settings` con una sesión activa
- **THEN** la navegación muestra el tiempo restante y el estado de la sesión con un acceso directo a `/focus`

#### Scenario: Sin sesión activa
- **WHEN** no hay ninguna sesión activa ni pausada
- **THEN** la navegación no muestra un temporizador en curso

### Requirement: Estados visuales del dial
El sistema SHALL representar visualmente los estados inactivo, en curso, pausado y completado del dial de enfoque.

#### Scenario: Sesión pausada
- **WHEN** la sesión activa pasa a estado pausado
- **THEN** el dial muestra un estado visual distinto al de curso que indica claramente la pausa

#### Scenario: Bloque completado
- **WHEN** el temporizador llega a cero y la sesión se completa
- **THEN** el dial muestra un estado visual de finalización antes de volver al estado inactivo o al siguiente bloque

### Requirement: Accesibilidad del progreso y avisos
El sistema SHALL exponer el progreso del temporizador y los avisos de estado mediante semántica accesible para tecnologías de asistencia.

#### Scenario: Lectura del dial
- **WHEN** una tecnología de asistencia enfoca el dial
- **THEN** recibe el rol de progreso, los valores actuales y una etiqueta comprensible

#### Scenario: Aviso de estado
- **WHEN** ocurre un cambio de estado o un error de acción
- **THEN** el mensaje se anuncia mediante una región viva sin anunciar cada tick del reloj

### Requirement: Controles accesibles en móvil
El sistema SHALL mantener los controles principales del temporizador accesibles en pantallas pequeñas sin requerir desplazamiento hasta el final del contenido.

#### Scenario: Vista móvil con sesión activa
- **WHEN** la persona usa la vista de enfoque en un viewport móvil con sesión activa
- **THEN** los controles de pausar, reanudar o detener permanecen visibles y accionables

### Requirement: Atajos de teclado del temporizador
El sistema SHALL ofrecer atajos de teclado para las acciones principales del temporizador cuando el foco no esté en un campo editable.

#### Scenario: Pausar con teclado
- **WHEN** la persona pulsa la tecla de pausa/reanudar con una sesión activa y sin foco en un input o textarea
- **THEN** el sistema alterna entre pausar y reanudar

#### Scenario: Atajo ignorado en campo editable
- **WHEN** la persona escribe en un campo de texto y pulsa un atajo del temporizador
- **THEN** el sistema no ejecuta la acción del temporizador

### Requirement: Modo inmersión
El sistema SHALL permitir ocultar la navegación durante un enfoque activo y SHALL ofrecer una salida explícita del modo inmersión.

#### Scenario: Activar modo inmersión
- **WHEN** la persona activa el modo inmersión durante un enfoque
- **THEN** la navegación de la app se oculta y el temporizador ocupa el espacio principal

#### Scenario: Salir del modo inmersión
- **WHEN** la persona solicita salir del modo inmersión
- **THEN** el sistema muestra la navegación nuevamente y conserva el estado de la sesión
