# Plan de la Fase B — Mapa base + mejora del editor

- **Estado:** En curso
- **Fecha:** 2026-11-21
- **Precede a:** Fase C (selección y carga on-demand)

## Objetivo

Levantar el frontend de app web flores con el mapa base (calles / satélite
híbrido / 3D) reutilizando el motor de apksuba, mostrar los 37 territorios desde
la base de datos, y **mejorar el editor** para que soporte el modelo nuevo
(manzanas y caras de negocio), no solo el contorno de territorios.

## Parte 1 — Frontend base (cliente/)

1. Inicializar el proyecto `cliente/` con Vite + React + MapLibre GL.
2. Copiar y adaptar de apksuba los helpers de mapa (sin PMTiles offline):
   - `mapStyleHelper.js` → estilos Calles (OpenFreeMap) y Satélite híbrido (Esri).
   - Lógica de inclinación 3D (pitch).
3. Servir los 37 territorios **desde la base de datos** (endpoint del servidor),
   no desde un JSON incrustado. Vista inicial ligera (solo contornos, sin
   manzanas) — RNF-03.
4. Conmutador Calles / Satélite y 3D on/off.

## Parte 2 — Endpoint de datos (servidor/)

1. Endpoint `GET /api/territorios` → devuelve los 37 territorios (id, numero,
   limites) para la vista inicial. Sin manzanas (se cargan on-demand en Fase C).
2. Base para los siguientes endpoints (manzanas por territorio) que se usarán en
   la Fase C.

## Parte 3 — Mejora del editor

### Estado actual del editor (verificado en `apksuba/app_base/editor.html`)
- Herramienta HTML standalone (867 líneas) con MapLibre.
- **Edita el contorno de los territorios**: vértices arrastrables, añadir/borrar
  puntos, dibujar polígono, deshacer/rehacer.
- Las 37 manzanas ("tarjetas") están **incrustadas como referencia visual
  estática** (`TARJETAS_RAW`), no son editables.
- Exporta JSON v3 / GeoJSON; guarda en localStorage; calles/satélite/oscuro.

### Problema
El editor actual sirve para territorios, pero app web flores necesita gestionar
**manzanas y caras de negocio**, que hoy el editor no permite crear ni editar.

### Mejoras propuestas para el editor de app web flores
1. **Editar manzanas** (no solo territorios): crear, mover vértices, borrar
   manzanas dentro de un territorio, con el mismo sistema de vértices arrastrables
   que ya existe para contornos.
2. **Numeración de caras visible** al seleccionar una manzana (reutiliza la
   decisión de A9: número = índice + 1 sobre cada arista).
3. **Marcar caras de negocio**: en el editor, poder señalar qué aristas de una
   manzana son de negocio (define `es_negocio`), que es una tarea de
   configuración (RF-28, RN-01).
4. **Exportar al formato nuevo**: generar la estructura que consume la base de
   datos (territorios + manzanas + caras), además del JSON v3 actual.
5. **Mantener lo que ya funciona**: deshacer/rehacer, satélite, modo oscuro,
   vista previa, importación. No romper el flujo existente.

### Decisiones pendientes del editor (a discutir al implementar la Parte 3)
- ¿El editor sigue siendo un HTML standalone, o se integra como una vista dentro
  de la app React? (El standalone es más simple de mantener aparte; integrarlo da
  coherencia pero es más trabajo.)
- ¿El editor escribe directo en la base de datos (vía servidor) o sigue
  trabajando con archivos JSON que luego se importan? (Hoy es por archivos.)

## Parte 4 — Puntos de referencia en 3D (nueva funcionalidad)

Ver `docs/decisiones/puntos-de-referencia-3d.md` (RF-45, RF-46).

1. Reutilizar el mecanismo de extrusión 3D de los Salones del Reino de apksuba
   (`fill-extrusion` por `altura_m`).
2. En el editor: dibujar el footprint del punto de referencia, con nombre, tipo,
   altura y color.
3. En el mapa: render 3D con visibilidad configurable.
4. Son solo orientativos: no tienen estado de progreso.

## Decisiones de la Fase B (confirmadas por el usuario)

- Editor **standalone** (RF-47) y por **archivos JSON** (RF-48).
- Nueva funcionalidad: **puntos de referencia en 3D** (RF-45, RF-46).

## Orden de trabajo de la Fase B

B.1 — Scaffold del cliente (Vite + React + MapLibre) y helpers de mapa.
B.2 — Endpoint de territorios en el servidor + conexión cliente.
B.3 — Vista inicial: 37 territorios sobre el mapa (calles/satélite/3D).
B.4 — Mejora del editor (manzanas + caras de negocio + export nuevo).
B.5 — Puntos de referencia en 3D (editor + render).

Cada sub-parte se prueba antes de seguir.
