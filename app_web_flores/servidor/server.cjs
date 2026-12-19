// =====================================================================
// server.cjs — Servidor de App Web Flores
// ---------------------------------------------------------------------
// Fase B.2: API REST mínima que sirve los datos geográficos desde SQLite
// y, en producción, el frontend compilado. Socket.IO (tiempo real) se
// añade en la Fase F.
//
// La base de datos es la fuente de verdad (ADR-001/003). Los clientes
// nunca tocan el archivo .db directamente: solo hablan con este servidor.
// =====================================================================

const path = require('path');
const express = require('express');
const { abrirDB, crearEsquema } = require('./db.cjs');

const app = express();
app.use(express.json());

// Asegura que el esquema exista al arrancar (idempotente, no borra datos).
crearEsquema();
const db = abrirDB();

// ---------------------------------------------------------------------
// Sentencias preparadas (se reutilizan; better-sqlite3 es síncrono)
// ---------------------------------------------------------------------
const qTerritorios = db.prepare(
  'SELECT id, numero, limites_json FROM territorios ORDER BY CAST(numero AS INTEGER)'
);
const qManzanasDeTerritorio = db.prepare(
  'SELECT id, numero, puntos_json FROM manzanas WHERE territorio_id = ? ORDER BY CAST(numero AS INTEGER)'
);
const qCarasDeManzana = db.prepare(
  `SELECT id, indice, estado_normal, es_negocio, estado_negocio
   FROM caras WHERE manzana_id = ? ORDER BY indice`
);

// Calcula el estado de predicación de una manzana a partir de sus caras
// normales (ADR-002): gris/sin_hacer, amarillo/parcial, verde/completo.
// Las caras de negocio no cuentan para el estado normal.
function estadoManzana(manzanaId) {
  const caras = qCarasDeManzana.all(manzanaId);
  let normales = 0, hechas = 0;
  for (const c of caras) {
    // Una cara cuenta como "normal" siempre (doble faceta): su estado_normal
    // es independiente de si además es de negocio.
    normales++;
    if (c.estado_normal === 'hecha') hechas++;
  }
  if (normales === 0) return 'sin_hacer';   // sin caras válidas -> no es completo
  if (hechas === 0) return 'sin_hacer';
  if (hechas === normales) return 'completo';
  return 'parcial';
}

// Calcula el estado de predicación de un territorio a partir de sus manzanas.
function estadoTerritorio(territorioId) {
  const manzanas = qManzanasDeTerritorio.all(territorioId);
  if (manzanas.length === 0) return 'sin_hacer';
  let algunAvance = false;
  let todasCompletas = true;
  for (const m of manzanas) {
    const e = estadoManzana(m.id);
    if (e !== 'sin_hacer') algunAvance = true;
    if (e !== 'completo') todasCompletas = false;
  }
  if (todasCompletas) return 'completo';
  if (algunAvance) return 'parcial';
  return 'sin_hacer';
}

// ---------------------------------------------------------------------
// API
// ---------------------------------------------------------------------

// Salud del servidor (para monitoreo; ADR-005).
app.get('/api/salud', (req, res) => {
  res.json({ ok: true, hora: new Date().toISOString() });
});

// Lista ligera de los 37 territorios para la vista inicial (RNF-03):
// contorno + estado general. SIN manzanas (se cargan on-demand en Fase C).
app.get('/api/territorios', (req, res) => {
  try {
    const filas = qTerritorios.all();
    const territorios = filas.map(t => ({
      id: t.id,
      numero: t.numero,
      limites: JSON.parse(t.limites_json),
      estado: estadoTerritorio(t.id)
    }));
    res.json({ territorios });
  } catch (err) {
    console.error('Error en /api/territorios:', err);
    res.status(500).json({ error: 'Error al leer territorios' });
  }
});

// Todas las manzanas de todos los territorios (para "Mostrar todos", RF-04).
// Una sola petición en vez de 37. Incluye caras y estado de cada manzana.
app.get('/api/manzanas', (req, res) => {
  try {
    const todas = db.prepare(
      'SELECT id, territorio_id, numero, puntos_json FROM manzanas'
    ).all().map(m => ({
      id: m.id,
      territorio_id: m.territorio_id,
      numero: m.numero,
      puntos: JSON.parse(m.puntos_json),
      estado: estadoManzana(m.id),
      caras: qCarasDeManzana.all(m.id).map(c => ({
        id: c.id,
        indice: c.indice,
        numero: c.indice + 1,
        estado_normal: c.estado_normal,
        es_negocio: c.es_negocio === 1,
        estado_negocio: c.estado_negocio
      }))
    }));
    res.json({ manzanas: todas });
  } catch (err) {
    console.error('Error en /api/manzanas:', err);
    res.status(500).json({ error: 'Error al leer todas las manzanas' });
  }
});

// Manzanas de un territorio (carga on-demand; se usa de lleno en Fase C).
app.get('/api/territorios/:id/manzanas', (req, res) => {
  try {
    const manzanas = qManzanasDeTerritorio.all(req.params.id).map(m => ({
      id: m.id,
      numero: m.numero,
      puntos: JSON.parse(m.puntos_json),
      estado: estadoManzana(m.id),
      caras: qCarasDeManzana.all(m.id).map(c => ({
        id: c.id,
        indice: c.indice,
        numero: c.indice + 1,
        estado_normal: c.estado_normal,
        es_negocio: c.es_negocio === 1,
        estado_negocio: c.estado_negocio
      }))
    }));
    res.json({ territorio_id: req.params.id, manzanas });
  } catch (err) {
    console.error('Error en /api/territorios/:id/manzanas:', err);
    res.status(500).json({ error: 'Error al leer manzanas' });
  }
});

// ---------------------------------------------------------------------
// Frontend compilado (en producción). En desarrollo el cliente corre
// aparte con Vite (puerto 5173) y usa el proxy.
// ---------------------------------------------------------------------
const DIST = path.join(__dirname, '..', 'cliente', 'dist');
app.use(express.static(DIST));

const PUERTO = process.env.PORT || 3000;
const server = app.listen(PUERTO, () => {
  console.log(`Servidor App Web Flores escuchando en el puerto ${PUERTO}`);
});

module.exports = { app, server };
