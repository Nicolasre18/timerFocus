# Spec Delta

## Purpose

Registra de forma manual las interrupciones que la persona sufre durante un bloque de enfoque, sin observar aplicaciones ni contenido del equipo, para hacer visible su frecuencia en el panel diario.

## ADDED Requirements

### Requirement: Registro manual de distracciones
El sistema SHALL permitir registrar una distracción durante un enfoque en curso mediante una etiqueta de texto introducida por la persona.

#### Scenario: Registrar una distracción
- **WHEN** la persona pulsa "Me distraje" e introduce "Mensajería"
- **THEN** se guarda una distracción con esa etiqueta, el momento actual y la sesión de enfoque activa

#### Scenario: Varias distracciones
- **WHEN** la persona registra tres distracciones durante el mismo enfoque
- **THEN** las tres quedan asociadas a esa sesión y al mismo día local

### Requirement: Registro limitado al enfoque
El sistema SHALL permitir registrar distracciones solo mientras una sesión de enfoque esté en curso y SHALL rechazar el registro durante descansos, pausas o fuera de sesión.

#### Scenario: Distracción durante un descanso
- **WHEN** la persona intenta registrar una distracción durante un descanso
- **THEN** la acción se rechaza y no se guarda ningún evento

#### Scenario: Distracción con el enfoque pausado
- **WHEN** la persona intenta registrar una distracción con el enfoque pausado
- **THEN** la acción se rechaza y no se guarda ningún evento

### Requirement: Validación de la etiqueta
El sistema SHALL exigir una etiqueta no vacía de hasta 80 caracteres y SHALL conservar el registro anterior si la validación falla.

#### Scenario: Etiqueta vacía
- **WHEN** la persona confirma el registro sin escribir una etiqueta
- **THEN** el sistema rechaza el registro y mantiene el formulario abierto

#### Scenario: Etiqueta demasiado larga
- **WHEN** la persona escribe más de 80 caracteres
- **THEN** el sistema rechaza el registro e indica el límite

### Requirement: Visualización de distracciones
El sistema SHALL mostrar las distracciones de la sesión en curso y SHALL incluir su número y marcas temporales en el panel del día.

#### Scenario: Ver la sesión en curso
- **WHEN** se registra una distracción durante un enfoque
- **THEN** la etiqueta aparece en la lista de la sesión activa

#### Scenario: Ver el panel del día
- **WHEN** la persona abre el panel del día en que se registraron distracciones
- **THEN** el contador de distracciones y las marcas de la cinta reflejan todos los eventos
