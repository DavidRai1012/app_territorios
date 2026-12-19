# Estado del editor — INCOMPLETO (aparcado para después del proyecto principal)

- **Estado:** ⚠️ **INCOMPLETO / EXPERIMENTAL**
- **Fecha:** 2026-11-21
- **Decisión del usuario:** el editor no está funcionando del todo; se aparca
  hasta **después** del proyecto principal. No se integra en la app por ahora.

## Qué funciona

- Edición del contorno de territorios (heredado del editor de apksuba).
- Capa de manzanas: dibujar/editar/borrar manzanas, marcar caras de negocio.
- Capa de puntos de referencia 3D: dibujar footprint, nombre/tipo/altura/color.
- Importar el formato real y exportar `territorios-flores.json`.

## Por qué se marca incompleto

El editor es "todo un desafío" (palabras del usuario): su mecánica es compleja y
no está suficientemente robusto ni probado para considerarse terminado. No se
puede integrar en la app en este estado (ver mejora futura MF1).

## Implicación para el proyecto

- **El editor NO es parte del alcance de la versión inicial.** Queda como
  herramienta auxiliar experimental.
- **La actualización de territorios se hace por el flujo de archivos + script**,
  no por el editor integrado (ver "Cómo actualizar territorios" abajo).
- La integración del editor en la app (MF1) queda para después del proyecto
  principal.

## Cómo actualizar los territorios mientras el editor está aparcado

El objetivo del usuario: que sea **fácil actualizar los territorios** de la app.
Flujo vigente y soportado (no depende del editor):

1. Los datos fuente están en `app_web_flores/datos/mapas/territorio_N.json`
   (formato real, 37 territorios).
2. Para aplicarlos a la base de datos:
   ```
   node scripts/importar-datos.cjs   # respalda y reimporta a SQLite
   node scripts/verificar-datos.cjs  # verifica integridad
   ```
3. El script hace respaldo automático en `backups/` antes de tocar nada.

Si en el futuro se necesita editar geometría, se puede usar el editor
(experimental) para producir `territorios-flores.json` y adaptarlo al import,
pero esto no es el flujo oficial hasta que el editor esté terminado.

## Pendiente para retomar el editor (futuro)

- Estabilizar y probar a fondo la edición de manzanas y puntos.
- Resolver la integración en la app (MF1): escribir a la BD vía servidor, solo
  rol admin, con respaldo y verificación de huella de caras (ADR-002).
