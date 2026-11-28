# Spec Delta

## Purpose

Gestiona las preferencias personales del temporizador y del panel, garantizando que se conserven entre dispositivos, se validen antes de aplicarse y puedan eliminarse los datos generados por el usuario.

## ADDED Requirements

### Requirement: Persistencia de ajustes por usuario
El sistema SHALL conservar por cuenta las duraciones de enfoque y descanso, el sonido, el inicio automático del descanso y la zona horaria, y SHALL recuperarlos al iniciar sesión en cualquier dispositivo.

#### Scenario: Cambiar y volver a abrir
- **WHEN** la persona cambia los ajustes y cierra sesión
- **THEN** al volver a iniciar sesión todos los valores siguen aplicados

#### Scenario: Otro usuario
- **WHEN** una persona distinta inicia sesión en el mismo navegador
- **THEN** ve sus propios ajustes y no los del usuario anterior

### Requirement: Validación de duraciones
El sistema SHALL aceptar solo minutos enteros entre 1 y 240 para el enfoque y entre 1 y 120 para el descanso, y SHALL rechazar cualquier otro valor.

#### Scenario: Valor fuera de rango
- **WHEN** la persona guarda 300 minutos de enfoque
- **THEN** el cambio se rechaza y se muestra el rango permitido

#### Scenario: Valor correcto
- **WHEN** la persona guarda 45 minutos de enfoque
- **THEN** el valor se aplica a las siguientes sesiones

### Requirement: Zona horaria
El sistema SHALL permitir seleccionar una zona horaria IANA, SHALL proponer por defecto la detectada en el navegador y SHALL usarla para las métricas del panel.

#### Scenario: Detección inicial
- **WHEN** una persona crea su cuenta desde Europa/Madrid
- **THEN** la zona horaria propuesta es Europa/Madrid

#### Scenario: Selección manual
- **WHEN** la persona elige America/New_York
- **THEN** los días del panel se calculan con esa zona horaria

### Requirement: Avisos sonoros
El sistema SHALL permitir activar o desactivar el sonido de los avisos de fin de bloque y SHALL aplicar la preferencia a todos los dispositivos del usuario.

#### Scenario: Sonido desactivado
- **WHEN** la persona desactiva el sonido y termina un enfoque
- **THEN** aparece el aviso visual sin reproducir sonido

### Requirement: Borrado de historial
El sistema SHALL permitir borrar todas las sesiones y distracciones del usuario previa confirmación, sin eliminar la cuenta ni los ajustes.

#### Scenario: Confirmar el borrado
- **WHEN** la persona confirma el borrado de historial
- **THEN** sus sesiones y distracciones desaparecen y el panel queda vacío

#### Scenario: Cancelar el borrado
- **WHEN** la persona cancela la confirmación
- **THEN** los datos permanecen intactos
