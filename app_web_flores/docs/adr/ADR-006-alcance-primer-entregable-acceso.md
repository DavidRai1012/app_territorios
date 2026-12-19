# ADR-006: Alcance del primer entregable y acceso sin datos personales

- **Estado:** Aceptado
- **Fecha:** 2026-11-21
- **Ámbito:** `app_web_flores/`
- **Reemplaza (para la v1):** [ADR-004](ADR-004-proteccion-de-acceso.md), que queda
  **diferido** (su esquema de personas con nombre llega después del primer entregable).

## Contexto

En una reunión sobre los datos que pediría la app, se concluyó que **guardar el
nombre y la ubicación de una persona es un dato sensible**. Como la idea de la app
está ganando atención, se decide **no manejar datos personales todavía** y hacerlo
bien más adelante, con las garantías adecuadas.

Por eso se **reduce y aclara el alcance del primer entregable**: registrar avance
de territorios **por fecha**, sin asociar los cambios a la identidad de personas
dentro del sistema.

## Decisión 1: La app NO guarda datos personales en el primer entregable

- **No** se guardan nombres, ni ubicación de personas, ni ningún dato personal.
- La identidad real (quién es cada quién) vive **fuera de la app**, en un **Excel
  aparte** que el responsable mantiene, asociando *PIN ↔ nombre*.
- La app solo conoce **PINs numéricos**, nunca nombres.

## Decisión 2: Modelo de acceso en tres capas (sin personas en la BD)

1. **Solo lectura (por defecto):** cualquiera que abra la URL ve el mapa y el
   progreso. Sin credenciales. (Se mantiene; es importante.)

2. **Contraseña general (puerta de edición):** para pasar de lectura a edición,
   se introduce una **contraseña general compartida**, igual para todo el grupo.

3. **PIN numérico individual (tras la contraseña general):** cada persona teclea
   su **PIN**. La app valida que el PIN esté en la lista de PINs permitidos. La
   app **no guarda el nombre**; solo usa el PIN.

Orden de la interacción: **contraseña general → PIN → sesión de edición**.

## Decisión 3: Configuración en el servidor (no hay pantalla de admin)

- La **contraseña general** y la **lista de PINs válidos** se configuran en el
  **servidor** (variables de entorno / archivo de configuración que edita el
  responsable). No existe, por ahora, una pantalla de administración dentro de la
  app (el rol "admin con gestión de personas" se difiere con el ADR-004).
- Cambiar la contraseña o los PINs = editar la configuración del servidor y
  reiniciar (o recargar config).

## Decisión 4: Autoría temporal por PIN + fecha

- Cada cambio de progreso registra **el PIN que lo hizo** y la **fecha/hora**.
- Es **temporal** y explícitamente provisional: el PIN es un semi-identificador
  que solo cobra significado al cruzarlo con el Excel externo. No se guarda nombre.
- Cuando llegue el sistema de personas (ADR-004, diferido), esta autoría por PIN
  se sustituye por autoría con identidad real.

## Decisión 5: Alcance del primer entregable

**Incluye:**
- Visualización de los 37 territorios y sus manzanas/caras (lectura para todos).
- Registro de **avance por fecha**: cuándo se terminó o se avanzó parte de un
  territorio/manzana/cara.
- Edición protegida por **contraseña general + PIN** (configurados en el servidor).
- Autoría temporal por PIN + fecha.
- Mapa satélite y 3D.
- Sincronización en tiempo real (Socket.IO).

**Mejor esfuerzo (ideal para el primer entregable, puede no alcanzar):**
- **Giroscopio** (RF-D2, antes diferido; ahora "mejor esfuerzo").
- **Ubicación / posición del usuario** (RF-D3, antes diferido; ahora "mejor
  esfuerzo"). *Nota: tiene un bug difícil de arreglar pendiente.*

**Diferido (después del primer entregable):**
- **Registro de personas** (nombre + PIN gestionados en la app) — ADR-004.
- Autoría con identidad real.
- Autenticación completa con cuentas (RF-D1).

## Decisión 6: Despliegue de prueba en GitHub (demo rápida)

Para mostrar algo **mañana** mientras se levanta el servidor de Oracle, se prepara
un **despliegue de prueba** usando infraestructura de GitHub (p.ej. GitHub Pages
para el frontend, o GitHub Actions/Codespaces). 

Limitaciones a tener presentes para la demo:
- GitHub Pages sirve **solo estáticos**: no corre el servidor Node/Socket.IO ni
  SQLite. Una demo en Pages mostraría el **mapa y los datos** (como archivos
  estáticos) pero **no** la edición en tiempo real ni la persistencia real.
- Para una demo **con** backend (edición + tiempo real), hace falta un host que
  ejecute Node (Oracle, o temporalmente un servicio gratuito tipo Render/Railway,
  o un túnel desde la máquina local).
- Se definirá en la tarea de despliegue de prueba qué nivel de demo se arma según
  el tiempo disponible (ver tablero, tarea de despliegue demo).

## Consecuencias

- **Cero datos personales** en la app durante el primer entregable: menor riesgo
  legal/ético mientras la idea madura.
- La identidad depende de un Excel externo (responsabilidad del responsable, fuera
  del sistema).
- El esquema es **provisional**: el PIN sin nombre y la autoría por PIN se
  reemplazan cuando se implemente el registro de personas (ADR-004).
- Giroscopio y ubicación pasan de "diferidos" a "mejor esfuerzo": se intentan, sin
  bloquear el entregable si no alcanzan.

## Modelo de datos (ajuste respecto a ADR-004)

- **Se elimina** (de la v1) la tabla `personas` con nombre. No hay `admins` con
  gestión en la app.
- Configuración de acceso (fuera de la BD): `CONTRASENA_GENERAL` y `PINS_VALIDOS`
  como variables de entorno del servidor.
- En la tabla `caras` (ADR-002), la autoría temporal usa:
  - `actualizado_por_pin` (el PIN, no el nombre),
  - `actualizado_en` (fecha/hora ISO).
