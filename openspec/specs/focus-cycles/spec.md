# focus-cycles Specification

## Purpose

Define ciclos de enfoque y descanso con descanso largo opcional para soportar rutinas tipo Pomodoro sin perder la semántica de sesión única.

## Requirements

### Requirement: Configuración de ciclos
El sistema SHALL permitir configurar el número de enfoques antes de un descanso largo y la duración del descanso largo dentro de límites válidos.

#### Scenario: Guardar configuración de ciclos
- **WHEN** la persona configura 4 enfoques por ciclo y 15 minutos de descanso largo
- **THEN** la configuración se guarda y se aplica a los siguientes ciclos

#### Scenario: Configuración inválida
- **WHEN** la persona introduce un valor fuera de rango para ciclos o descanso largo
- **THEN** el sistema rechaza el cambio y conserva la configuración anterior

### Requirement: Contador de ciclo visible
El sistema SHALL mostrar la posición del enfoque actual dentro del ciclo configurado cuando hay un ciclo activo.

#### Scenario: Enfoque en progreso
- **WHEN** la persona está en el segundo enfoque de un ciclo de cuatro
- **THEN** la interfaz indica que el ciclo actual está en 2 de 4

### Requirement: Descanso largo al completar el ciclo
El sistema SHALL ofrecer o iniciar un descanso largo cuando se completa el último enfoque del ciclo, según la configuración de inicio automático.

#### Scenario: Inicio automático con descanso largo
- **WHEN** termina el cuarto enfoque de un ciclo de cuatro y el inicio automático está activado
- **THEN** el sistema inicia un descanso con la duración de descanso largo configurada

#### Scenario: Inicio manual con descanso largo
- **WHEN** termina el último enfoque del ciclo y el inicio automático está desactivado
- **THEN** el sistema no crea sesión automáticamente y ofrece iniciar el descanso largo

### Requirement: Reinicio del conteo de ciclo
El sistema SHALL reiniciar el conteo de ciclo después de completar o iniciar el descanso largo correspondiente.

#### Scenario: Descanso largo completado
- **WHEN** se completa el descanso largo del ciclo
- **THEN** el siguiente enfoque cuenta como el primero del nuevo ciclo
