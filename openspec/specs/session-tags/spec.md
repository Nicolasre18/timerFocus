# session-tags Specification

## Purpose

Permite clasificar sesiones de enfoque mediante etiquetas por usuario para analizar el tiempo invertido por categoría.

## Requirements

### Requirement: Gestión de etiquetas por usuario
El sistema SHALL permitir crear y reutilizar etiquetas de sesión propias del usuario, aisladas de otros usuarios.

#### Scenario: Crear etiqueta
- **WHEN** la persona crea una etiqueta llamada "Estudio"
- **THEN** la etiqueta queda disponible para sus siguientes sesiones

#### Scenario: Aislamiento de etiquetas
- **WHEN** un usuario distinto inicia sesión
- **THEN** no ve ni puede usar las etiquetas creadas por otro usuario

### Requirement: Asignación de etiqueta al iniciar enfoque
El sistema SHALL permitir asignar una etiqueta opcional al iniciar una sesión de enfoque.

#### Scenario: Iniciar enfoque con etiqueta
- **WHEN** la persona inicia un enfoque y selecciona la etiqueta "Trabajo"
- **THEN** la sesión creada queda asociada a esa etiqueta

#### Scenario: Iniciar enfoque sin etiqueta
- **WHEN** la persona inicia un enfoque sin seleccionar etiqueta
- **THEN** la sesión se crea sin etiqueta y el flujo no se bloquea

### Requirement: Métricas y filtrado por etiqueta
El sistema SHALL permitir filtrar el historial y mostrar métricas agregadas por etiqueta en el panel.

#### Scenario: Filtrar por etiqueta
- **WHEN** la persona filtra el historial por "Estudio"
- **THEN** el panel muestra solo sesiones asociadas a esa etiqueta

#### Scenario: Resumen por etiqueta
- **WHEN** existen sesiones con distintas etiquetas en el periodo consultado
- **THEN** el panel muestra un resumen de tiempo de enfoque por etiqueta
