// =====================================================================
// generar-bundle-editor.cjs — Arma un único JSON con los 37 territorios
// y sus manzanas, en un formato que el editor puede importar.
// ---------------------------------------------------------------------
// Útil para cargar los datos reales en el editor (que por defecto solo
// trae "Las Flores" sin manzanas). Salida: editor/datos-reales.json
// =====================================================================

const fs = require('fs');
const path = require('path');

const DIR_MAPAS = path.join(__dirname, '..', 'datos', 'mapas');
const SALIDA = path.join(__dirname, '..', 'editor', 'datos-reales.json');

const territorios = [];
const archivos = fs.readdirSync(DIR_MAPAS)
  .filter(f => /^territorio_\d+\.json$/.test(f))
  .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));

for (const f of archivos) {
  const d = JSON.parse(fs.readFileSync(path.join(DIR_MAPAS, f), 'utf8'));
  territorios.push({
    territorio_id: d.territorio_id,
    numero_territorio: d.numero_territorio,
    limites: d.limites || [],
    manzanas: (d.manzanas || []).map(m => ({
      id: m.id,
      numero: m.numero,
      puntos: m.puntos || [],
      caras_negocio: [] // sin negocios en los datos de prueba
    }))
  });
}

const bundle = { formato: 'flores-v1', actualizado: new Date().toISOString().slice(0, 10), territorios };
fs.writeFileSync(SALIDA, JSON.stringify(bundle, null, 1));
console.log(`Generado ${SALIDA} con ${territorios.length} territorios y ${territorios.reduce((s, t) => s + t.manzanas.length, 0)} manzanas.`);
