# focus-goals-streaks Specification

## Purpose

Añade una meta diaria de enfoque y una racha de constancia para que el panel comunique progreso y continuidad.

## Requirements

### Requirement: Meta diaria de enfoque
El sistema SHALL permitir definir una meta diaria de minutos de enfoque y SHALL persistirla en la configuración del usuario.

#### Scenario: Guardar meta diaria
- **WHEN** la persona define una meta diaria de 120 minutos
- **THEN** la meta se guarda y se usa en el panel del día

#### Scenario: Meta inválida
- **WHEN** la persona introduce una meta fuera del rango permitido
- **THEN** el sistema rechaza el cambio y conserva la meta anterior

### Requirement: Progreso de meta diaria
El sistema SHALL mostrar el progreso de enfoque del día seleccionado frente a la meta diaria configurada.

#### Scenario: Progreso parcial
- **WHEN** la persona ha completado 60 minutos de enfoque y su meta diaria es 120
- **THEN** el panel muestra que lleva 60 de 120 minutos y el progreso correspondiente

#### Scenario: Meta alcanzada
- **WHEN** el tiempo de enfoque del día alcanza o supera la meta diaria
- **THEN** el panel indica que la meta del día está cumplida

### Requirement: Racha de días consecutivos
El sistema SHALL calcular y mostrar la racha de días consecutivos en los que el usuario alcanzó su meta diaria de enfoque.

#### Scenario: Racha activa
- **WHEN** el usuario ha alcanzado su meta diaria en el día actual y en los dos días anteriores
- **THEN** el panel muestra una racha de tres días

#### Scenario: Racha interrumpida
- **WHEN** un día local pasa sin alcanzar la meta diaria
- **THEN** la racha se reinicia según el historial de cumplimiento
