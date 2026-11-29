# session-history-management Specification

## Purpose

Mejora la gestión del historial para revisar, exportar y corregir sesiones con controles claros y seguros.

## Requirements

### Requirement: Historial filtrable y paginado
El sistema SHALL permitir filtrar el historial de sesiones por tipo y estado, y SHALL paginar los resultados cuando el volumen lo requiera.

#### Scenario: Filtrar por tipo
- **WHEN** la persona filtra el historial por sesiones de enfoque
- **THEN** la lista muestra solo sesiones de tipo enfoque

#### Scenario: Navegar por páginas
- **WHEN** el historial tiene más resultados que el tamaño de página
- **THEN** la persona puede navegar entre páginas sin perder los filtros activos

### Requirement: Exportación CSV por rango de fechas
El sistema SHALL permitir exportar a CSV las sesiones dentro de un rango de fechas local seleccionado por el usuario.

#### Scenario: Exportar rango con datos
- **WHEN** la persona selecciona un rango con sesiones y solicita exportar CSV
- **THEN** el sistema descarga un CSV con las sesiones incluidas en ese rango

#### Scenario: Exportar rango vacío
- **WHEN** la persona selecciona un rango sin sesiones
- **THEN** el sistema informa que no hay datos y no descarga un archivo vacío

### Requirement: Eliminación de sesión con confirmación
El sistema SHALL permitir eliminar una sesión registrada por error solo tras confirmación explícita del usuario.

#### Scenario: Confirmar eliminación
- **WHEN** la persona confirma la eliminación de una sesión del historial
- **THEN** la sesión y sus distracciones asociadas dejan de aparecer en el panel y métricas

#### Scenario: Cancelar eliminación
- **WHEN** la persona cancela la confirmación de eliminación
- **THEN** la sesión permanece sin cambios
