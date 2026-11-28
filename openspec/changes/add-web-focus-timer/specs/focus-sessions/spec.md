# Spec Delta

## Purpose

Define el ciclo de vida de los bloques de enfoque y descanso en la versión web, con reloj de pared, una sola sesión activa por usuario y recuperación ante recargas o cambios de dispositivo.

## ADDED Requirements

### Requirement: Duraciones configurables
El sistema SHALL permitir configurar la duración del enfoque y del descanso en minutos enteros positivos, dentro de los límites definidos, y SHALL aplicar los valores a las siguientes sesiones.

#### Scenario: Cambiar la duración
- **WHEN** la persona define 40 minutos de enfoque y 10 de descanso en Ajustes
- **THEN** las siguientes sesiones usan 40 y 10 minutos respectivamente

#### Scenario: Valor inválido
- **WHEN** la persona introduce 0, un valor negativo o un texto no numérico
- **THEN** el sistema rechaza el cambio y conserva la configuración anterior

### Requirement: Inicio y una sola sesión activa
El sistema SHALL permitir iniciar un bloque de enfoque o descanso y SHALL mantener como máximo una sesión activa por usuario, rechazando cualquier inicio que suponga una segunda sesión.

#### Scenario: Iniciar un enfoque
- **WHEN** la persona pulsa "Iniciar enfoque" sin sesión activa
- **THEN** se crea una sesión de enfoque en curso con la duración configurada

#### Scenario: Iniciar durante un descanso
- **WHEN** hay un descanso en curso y la persona intenta iniciar un enfoque
- **THEN** la acción se rechaza y el descanso continúa activo

### Requirement: Pausa, reanudación y detención
El sistema SHALL permitir pausar, reanudar y detener la sesión activa, SHALL conservar el tiempo restante mientras está pausada y SHALL acumular el tramo pausado para que no se descuente del bloque.

#### Scenario: Pausar un enfoque
- **WHEN** la persona pausa después de 5 minutos de un bloque de 25
- **THEN** el temporizador muestra 20 minutos restantes y deja de avanzar

#### Scenario: Reanudar un descanso
- **WHEN** la persona reanuda un descanso pausado
- **THEN** el temporizador continúa desde el tiempo restante anterior y el tramo pausado queda registrado

#### Scenario: Detener la sesión
- **WHEN** la persona pulsa "Detener"
- **THEN** la sesión se cierra con estado detenido y no queda ninguna sesión activa

### Requirement: Tiempo por reloj de pared
El sistema SHALL calcular el tiempo restante a partir del instante de inicio, la duración planificada y el tiempo acumulado en pausa, sin depender de un contador que avance en la pestaña.

#### Scenario: Pestaña en segundo plano
- **WHEN** el navegador ralentiza los temporizadores de una pestaña en segundo plano
- **THEN** el tiempo restante mostrado al volver coincide con el transcurrido en reloj real

### Requirement: Sin pausa automática
El sistema SHALL NOT pausar una sesión por ocultar la pestaña ni por falta de entrada del usuario, y SHALL requerir una acción manual para pausar.

#### Scenario: Cambiar de pestaña
- **WHEN** la persona cambia a otra pestaña durante un enfoque
- **THEN** la sesión sigue en curso y el tiempo continúa descontando

#### Scenario: Volver tras un rato
- **WHEN** la persona vuelve a la pestaña sin haber pulsado "Pausar"
- **THEN** la sesión permanece en curso y muestra el tiempo restante real

### Requirement: Finalización del bloque
El sistema SHALL marcar la sesión como completada cuando se agote el tiempo, SHALL emitir un aviso y SHALL dejar de tener sesión activa.

#### Scenario: Terminar un enfoque
- **WHEN** el temporizador de un enfoque llega a cero con la pestaña abierta
- **THEN** la sesión se marca completada, aparece un aviso y no queda sesión activa

#### Scenario: Expirar sin la pestaña abierta
- **WHEN** la persona vuelve después de que el tiempo de la sesión haya expirado
- **THEN** la sesión se marca completada al cargar y se muestra un aviso sobre lo ocurrido

### Requirement: Inicio automático del descanso
Si la opción está activada, el sistema SHALL iniciar un descanso inmediatamente después de completar un enfoque; si está desactivada, SHALL requerir inicio manual.

#### Scenario: Opción activada
- **WHEN** termina un enfoque con el inicio automático activado
- **THEN** se crea un descanso en curso con la duración configurada

#### Scenario: Opción desactivada
- **WHEN** termina un enfoque con el inicio automático desactivado
- **THEN** no se crea ninguna sesión y la persona debe iniciar el descanso

### Requirement: Sincronización y recuperación
El sistema SHALL conservar la sesión activa en la nube, SHALL reflejar sus cambios en todas las pestañas y dispositivos del mismo usuario y SHALL restaurarla al volver sin marcarla como interrumpida por una recarga.

#### Scenario: Recargar la página
- **WHEN** la persona recarga la página con un enfoque en curso
- **THEN** se muestra la misma sesión con el tiempo restante calculado

#### Scenario: Abrir otro dispositivo
- **WHEN** la persona abre la aplicación en otro dispositivo con la misma cuenta
- **THEN** ve la sesión activa y los mismos controles que en el primer dispositivo

#### Scenario: Acción simultánea
- **WHEN** dos pestañas intentan pausar la misma sesión a la vez
- **THEN** solo una transición se aplica y la otra refleja el estado real sin duplicar el tiempo pausado
