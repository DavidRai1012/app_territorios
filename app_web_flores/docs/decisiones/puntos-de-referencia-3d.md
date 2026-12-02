# Puntos de referencia en 3D

- **Estado:** Propuesta aceptada (nueva funcionalidad)
- **Fecha:** 2026-11-21
- **Origen:** idea del usuario durante la Fase B.
- **Relacionado con:** RF-45, RF-46, editor (Fase B parte 3), mapa 3D (RF-25).

## Idea

Permitir dibujar **lugares especiales / puntos de referencia** (además de los
territorios y manzanas) y que aparezcan **en 3D sobre el mapa**, del mismo modo
que apksuba resalta los Salones del Reino con relieve 3D.

Ejemplos de puntos de referencia: una iglesia, un parque, un centro comercial, un
colegio, un edificio alto que sirva para orientarse al predicar.

## Base existente (reutilizable de apksuba)

apksuba ya resuelve esto para los Salones del Reino. Verificado en el código:

- **Modelo de datos** (`apksuba/app_base/src/data/edificios.json`): cada edificio
  tiene `id`, `nombre`, `tipo`, `techo`, `pisos`, `altura_m`, `color` y
  `poligonos` (el footprint o planta en [lat, lng]).
- **Render 3D** (`MapLibreMap.jsx`): capa `edificios-3d` de tipo
  `fill-extrusion`, que extruye el polígono usando `altura_m` como altura. Más
  faldones y cumbreras de techo (`techos.js`) para un efecto de tejado.
- Marcador + etiqueta que aparecen según el zoom.

App web flores puede **copiar y adaptar** este mismo mecanismo para los puntos de
referencia, sin inventar nada nuevo.

## Alcance propuesto para app web flores

1. **Modelo de datos**: tabla/colección `puntos_referencia` análoga a los
   edificios de apksuba:
   - `id`, `nombre`, `tipo` (ej. "iglesia", "parque", "colegio", "otro"),
     `altura_m`, `color`, `geometria` (polígono del footprint).
2. **Dibujo en el editor** (Fase B parte 3): poder dibujar el polígono del punto
   de referencia igual que se dibuja un contorno, asignarle nombre, tipo, altura y
   color.
3. **Render en el mapa**: mostrar los puntos de referencia como extrusión 3D
   (`fill-extrusion` con `altura_m`), reutilizando el enfoque de apksuba.
4. **Visibilidad configurable**: poder mostrar/ocultar los puntos de referencia
   (como el toggle de salones en apksuba), para no saturar el mapa.

## Decisiones pendientes (a resolver al implementar)

- ¿Los puntos de referencia son **globales** (se ven siempre, en cualquier
  territorio) o se asocian a un territorio? Propuesta: globales, como los salones.
- ¿Se incluyen en el modelo de datos SQLite (nueva tabla) o se manejan como un
  JSON aparte, igual que `edificios.json` en apksuba? Propuesta: tabla SQLite
  `puntos_referencia`, para que sean editables y sincronizables; evaluar al
  implementar.
- ¿Llevan faldones/cumbreras de techo como los salones, o basta una extrusión
  simple de caja? Propuesta: extrusión simple al inicio; el tejado detallado es
  un extra opcional.

## Relación con otras decisiones

- No afecta el cálculo de progreso de territorios/manzanas/negocios: los puntos
  de referencia son **solo visuales/orientativos**, no tienen estado de avance.
- Iconos y etiquetas en SVG (UI-01) cuando apliquen.
