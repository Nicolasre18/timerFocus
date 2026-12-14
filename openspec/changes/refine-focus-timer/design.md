# Refinamiento del temporizador

- Priorizar el reloj y sus acciones en `/focus`. Mostrar etiquetas y distracciones cuando correspondan a la sesión.
- Cumplir los requisitos de inmersión, controles móviles, atajos y avisos accesibles de `focus-ui-experience`.
- Derivar el reloj de las marcas de tiempo existentes y actualizar solo sus lecturas mientras la sesión esté activa.
- Consultar el estado actual, el último bloque y las distracciones de esa sesión. Para los ciclos, consultar el último descanso largo completado y como máximo el número configurado de enfoques posteriores.
- Consultar el historial por fechas locales y paginar por fecha e ID. Conservar los bloques que cruzan la medianoche en el panel y las distracciones posteriores al último día en exportaciones por rango.
- Verificar inicio, pausa, reanudación, cierre, registro de distracciones e inmersión en móvil y escritorio. Ejecutar comprobaciones estáticas y pruebas unitarias.
