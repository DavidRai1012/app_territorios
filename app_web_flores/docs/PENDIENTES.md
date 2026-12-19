# Lista de pendientes — App Web Flores

> Tablero de control para no perder el hilo durante la planificación e implementación.
> Última actualización: 2026-11-20.
> Estados: ⬜ pendiente · 🔄 en curso · ✅ hecho · ⏸️ diferido

---

## A. Planificación (en curso)

| # | Tema | Estado | Notas |
|---|---|---|---|
| A1 | Stack tecnológico (ADR-001) | ✅ | SQLite aprobado |
| A2 | Modelo de datos y caras de negocio (ADR-002) | ✅ | Modelo 1, tipo B descartado |
| A3 | Regla "un modo a la vez" | ✅ | Documentada |
| A4 | Maletín en vista de territorios | ✅ | Opción A: `labelPoint` automático |
| A5 | Regla de negocio: identificar caras de negocio en modo predicación (días especiales) | ✅ | RN-01; matiz ver/marcar documentado |
| A6 | ADR-003: Sincronización y resolución de conflictos (Socket.IO) | ✅ | Optimista + LWW + silencioso + cola offline + indicador conexión |
| A7 | ADR-004: Protección de acceso (lectura / editor-PIN / admin) | ✅ | 3 niveles, PIN por sesión, varios admin, bcrypt |
| A8 | ADR-005: Despliegue Oracle Cloud Always Free | ⏸️ | Plan documentado. **Decisión pendiente: Always Free vs PAYG** (se decide al final, antes de Fase G) |
| A9 | Diseño detallado del menú de manzana (lista de caras + maletín por cara) | ✅ | Números con manzana seleccionada, solo lista, bottom sheet, orden polígono |
| A10 | Sección "territorios de negocio" del informe | ⏸️ | Tema abierto TA-01 (diferido) |

---

## B. Implementación (no iniciada; tras aprobar planificación)

| # | Fase | Estado | Entregable |
|---|---|---|---|
| B1 | Fase A — Esqueleto + datos + migración | ✅ | 37 territorios / 124 manzanas / 620 caras importados y verificados. Estados en blanco (datos de prueba). Traslado de estados antiguos escrito pero desactivado. |
| B2 | Fase B — Mapa base (calles/satélite/3D) + 37 territorios | ✅ | Mapa y API listos. **Editor marcado INCOMPLETO/aparcado** (ver `docs/fases/ESTADO-EDITOR.md`); no entra en la versión inicial. Actualización de territorios vía scripts de importación. |
| B3 | Fase C — Selección (solo este / todos / múltiple) + carga on-demand | ✅ | **C.1** carga al seleccionar · **C.2** mostrar solo este/todos/vista general · **C.3** selección múltiple con botón "Añadir" (toggle), territorios seleccionados resaltados, carga combinada de manzanas. Falta probar C.3 en navegador. **→ Sigue hito H1 (ajustar territorios/manzanas con editor).** |
| B4 | Fase D — Caras y menú (completar manzana, lista↔mapa, estados) | ⬜ | |
| B5 | Fase E — Negocios (caras de negocio, maletines, vista aislada) | ⬜ | |
| B6 | Fase F — Socket.IO (tiempo real, persistencia, reconexión, clave) | ⬜ | |
| B7 | Fase G — Despliegue Oracle Cloud | ⬜ | |
| B8 | Fase H — Empaquetado APK de app web flores (independiente) | ⬜ | RF-29 / RNF-23 |

---

## Hitos de edición de datos (los hace el usuario)

| # | Hito | Cuándo | Estado |
|---|---|---|---|
| H1 | El usuario mejora/corrige territorios y manzanas con el nuevo editor, y reimporta (con respaldo) | **Entre Fase C y Fase D**, cuando ya se ven las manzanas en la app. No en paralelo al trabajo del agente. | ⬜ |

Motivo del momento: en la Fase C se ven las manzanas por primera vez (ahí se
descubre qué corregir), y las fases D/E deben construirse sobre datos ya estables
para no reactivar la verificación de huella geohash (ADR-002) sobre caras con
estado.

## Mejoras futuras (registradas, no planificadas aún)

| # | Mejora | Notas |
|---|---|---|
| MF1 | **Integrar el editor dentro de la app** para modificar territorios/manzanas/puntos desde la propia página cuando algo cambie, sin exportar/importar archivos. | Revisa la decisión actual (editor standalone + JSON, RF-47/RF-48). Implicaría que el editor escriba a la BD vía servidor, restringido a rol **admin** (ADR-004), con respaldo antes de guardar y verificación de huella de caras (ADR-002). Evaluar después de que la app esté estable. Idea del usuario en Fase B. |

## Cambio de alcance del primer entregable (ADR-006, 2026-11-21)

- **Sin datos personales en la app**: no se guardan nombres. Acceso = contraseña
  general (compartida) + PIN numérico; config en el servidor. Autoría temporal por
  PIN + fecha. La asociación PIN↔nombre vive en un Excel externo.
- **Registro por fecha** del avance de territorios (RF-54).
- **Giroscopio y ubicación**: pasan a "mejor esfuerzo" (RF-D2/RF-D3). Ubicación
  tiene un bug difícil pendiente.
- **Registro de personas**: diferido (RF-D5 / ADR-004), después del entregable.

| # | Tarea nueva | Estado | Notas |
|---|---|---|---|
| D1 | Demo vía TÚNEL desde la máquina local (al final de la sesión) | ⬜ | Decidido: túnel (expone localhost con Node/Socket.IO/SQLite reales). Se arma al final, no ahora. |
| D2 | Implementar acceso v1: contraseña general + PIN (config en servidor), autoría por PIN+fecha | ⬜ | ADR-006. Fase F (tiempo real/acceso) o antes si se necesita para la demo. |

## C. Tareas operativas pendientes

| # | Tarea | Estado | Notas |
|---|---|---|---|
| C1 | Borrar el cascarón vacío bloqueado en `C:\Users\usuario\Desktop\app_territorios` | ⬜ | Lo hace el usuario (cerrar Explorador/terminal viejo) |
| C2 | Rama de trabajo para app web flores | ✅ | Rama `app-web-flores` creada y activa; se trabaja aquí sin tocar `main`. Identidad local: davidrraimol1012@gmail.com |
| C3 | Organizar/limpiar el repo (está desordenado: APKs sueltos, docs legadas, para_servidor, etc.) | ⬜ | Hacerlo en un punto conveniente del desarrollo (no urgente) |

---

## Regla de oro de este tablero

No empezar una tarea nueva sin cerrar o pausar explícitamente la anterior. Si surge
una idea, se anota aquí y se retoma el hilo actual.
