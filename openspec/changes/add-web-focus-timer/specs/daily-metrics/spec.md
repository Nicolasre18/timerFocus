# Spec Delta

## Purpose

Convierte las sesiones guardadas en una vista diaria que permite evaluar el tiempo de enfoque, el descanso, las distracciones registradas y su evolución semanal, con exportación portable de los datos.

## ADDED Requirements

### Requirement: Métricas del día
El sistema SHALL mostrar, para un día local seleccionado, tiempo monitoreado, tiempo de enfoque, tiempo de descanso, sesiones de enfoque completadas y número de distracciones.

#### Scenario: Día con actividad
- **WHEN** la persona abre el panel de un día con dos enfoques completados y tres distracciones
- **THEN** el panel muestra esos valores junto al tiempo monitoreado total

#### Scenario: Día sin actividad
- **WHEN** la persona consulta un día sin sesiones registradas
- **THEN** el panel muestra los valores en cero e invita a iniciar un enfoque

### Requirement: Atribución a la zona horaria del usuario
El sistema SHALL atribuir cada sesión y distracción al día local de la zona horaria configurada por el usuario y SHALL repartir las sesiones que cruzan la medianoche entre ambos días.

#### Scenario: Sesión que cruza medianoche
- **WHEN** una sesión va de las 23:40 a las 00:10 en la zona horaria del usuario
- **THEN** 20 minutos se contabilizan en el primer día y 10 en el siguiente

#### Scenario: Cambio de zona horaria
- **WHEN** la persona cambia su zona horaria en Ajustes
- **THEN** las métricas del panel se recalculan usando la nueva zona

### Requirement: Cinta del día
El sistema SHALL mostrar una cinta de 24 horas con los bloques de enfoque y descanso del día y una marca por cada distracción registrada.

#### Scenario: Día con sesiones y distracciones
- **WHEN** el día tiene un enfoque, un descanso y una distracción
- **THEN** la cinta muestra un bloque de enfoque, un bloque de descanso y una marca en el instante de la distracción

### Requirement: Tendencia de siete días
El sistema SHALL mostrar una comparación de los últimos siete días locales, incluido el actual, con los minutos de enfoque y de descanso de cada día.

#### Scenario: Ver la semana
- **WHEN** la persona abre el panel
- **THEN** ve la gráfica de los siete días anteriores incluido el actual

### Requirement: Exportación CSV
El sistema SHALL permitir exportar a CSV las sesiones del día seleccionado con fecha, tipo, inicio, fin, minutos planificados, minutos pausados, estado y distracciones asociadas.

#### Scenario: Exportar un día con datos
- **WHEN** la persona pulsa "Exportar CSV" en un día con sesiones
- **THEN** se descarga un fichero con una fila por sesión y las columnas indicadas

#### Scenario: Exportar sin datos
- **WHEN** la persona pulsa "Exportar CSV" en un día sin sesiones
- **THEN** el sistema indica que no hay datos y no descarga ningún fichero

### Requirement: Distinción semántica del tiempo
El sistema SHALL etiquetar el total mostrado como "Tiempo monitoreado" y SHALL NOT presentarlo como tiempo total de pantalla del equipo.

#### Scenario: Etiqueta del panel
- **WHEN** se muestran las métricas de un día
- **THEN** el total aparece como "Tiempo monitoreado" con una nota de que solo cubre las sesiones
