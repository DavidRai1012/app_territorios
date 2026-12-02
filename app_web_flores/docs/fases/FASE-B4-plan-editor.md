# Plan de B.4 — Mejora del editor (extender el existente)

- **Estado:** Propuesta para validar
- **Fecha:** 2026-11-21
- **Enfoque elegido:** Opción 1 (extender el editor), copiado a
  `app_web_flores/editor/editor.html`. apksuba queda intacto.

## Qué hace el editor HOY (verificado, 867 líneas)

- Edita **territorios**: cada territorio tiene `poligonos` (anillos). Se le
  llama "partes" a cada anillo del contorno.
- Vértices arrastrables, añadir punto intermedio, doble clic/clic derecho borra,
  dibujar polígono nuevo, undo/redo, satélite, modo oscuro.
- Las 37 "tarjetas" (manzanas) están incrustadas (`TARJETAS_RAW`) SOLO como
  referencia visual (capa punteada). No son editables.
- Importa v3/GeoJSON/formato viejo; exporta JSON v3 y GeoJSON.

## Qué le falta para app web flores

El modelo nuevo es territorio → **manzanas** → **caras** (con faceta de negocio).
El editor hoy no permite crear/editar manzanas ni marcar caras de negocio.

## Alcance propuesto para B.4 (incremental, por sub-pasos)

### B.4.1 — Modelo y carga
- Extender el estado del editor para que cada territorio tenga, además de
  `poligonos` (contorno), una lista de `manzanas` (cada una: id, numero, puntos).
- Importar el formato real (los `territorio_N.json`: `limites` + `manzanas[]`) y
  exportar ese mismo formato, para que alimente el script de la Fase A.

### B.4.2 — Edición de manzanas
- Un "modo manzanas": al entrar a un territorio, listar sus manzanas, poder
  seleccionar una y editar sus vértices con el mismo sistema ya existente.
- Crear manzana nueva (dibujar polígono), borrar manzana, numerarlas.
- Reutiliza TODA la mecánica de vértices/dibujo/undo-redo que ya funciona.

### B.4.3 — Caras de negocio
- Con una manzana seleccionada, mostrar el número de cada arista (número =
  índice + 1, decisión A9).
- Poder marcar/desmarcar una arista como "de negocio" (`es_negocio`). Esto es
  configuración (RF-28), no progreso.
- Export incluye qué caras son de negocio.

### B.4.4 — Export al formato que consume la base de datos
- Generar un JSON que el script `importar-datos.cjs` pueda leer, incluyendo
  territorios, manzanas y marca de caras de negocio.
- Mantener también el export v3/GeoJSON actual (no romper nada).

## Decisiones de alcance (confirmadas por el usuario)

1. **Un solo editor** con un conmutador de capa de edición:
   **Contorno / Manzanas / Puntos de referencia**. No se abren varias herramientas.
2. **El editor solo define CUÁLES caras son de negocio** (configuración). El estado
   hecho/sin_hacer del negocio es responsabilidad de la app, no del editor (RF-28).
3. **Los puntos de referencia 3D son una tercera capa editable** dentro del mismo
   editor (se implementan en B.5).

## Nota sobre créditos

B.4 es la parte más extensa de la Fase B (bastante código nuevo en el editor). Se
hará por sub-pasos (B.4.1 → B.4.4) con verificación entre cada uno, para revisar
antes de seguir y no generar trabajo de más.
