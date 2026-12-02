// =====================================================================
// mapStyleHelper.js — Estilos de mapa (Calles / Satélite híbrido)
// ---------------------------------------------------------------------
// Adaptado de apksuba. Se eliminó toda la lógica de mapa offline (PMTiles):
// app web flores es una web con internet. Solo quedan los estilos online.
// =====================================================================

import { LIBERTY_STYLE_URL, ESRI_SATELLITE_URL } from '../config/mapa';

let cachedLibertyStyle = null;
let cachedSatStyle = null;

// Tiempo máximo de espera del estilo online antes de rendirse.
const TIMEOUT_ONLINE_MS = 8000;

// Detecta las fuentes tipográficas disponibles en el estilo (glyphs).
export function pickFonts(style) {
  let bold = null, reg = null;
  for (const l of (style?.layers || [])) {
    const f = l.layout && l.layout['text-font'];
    if (Array.isArray(f) && f.length && f.every(x => typeof x === 'string')) {
      if (!bold && /bold/i.test(f[0])) bold = f;
      if (!reg && !/bold/i.test(f[0])) reg = f;
      if (bold && reg) break;
    }
  }
  return {
    bold: bold || reg || ['Noto Sans Bold', 'Open Sans Bold'],
    reg: reg || ['Noto Sans Regular', 'Open Sans Regular']
  };
}

// Obtiene el estilo base de calles (Liberty de OpenFreeMap). Se cachea.
// Devuelve null si no hay internet o el servidor no responde a tiempo.
export async function getLibertyStyle() {
  if (cachedLibertyStyle) return cachedLibertyStyle;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_ONLINE_MS);
  try {
    const res = await fetch(LIBERTY_STYLE_URL, { signal: controller.signal });
    if (!res.ok) return null;
    cachedLibertyStyle = await res.json();
    return cachedLibertyStyle;
  } catch (err) {
    console.warn('Estilo de calles no disponible:', err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Estilo de calles para el mapa. Devuelve { style, esLocal:false }.
// (Se conserva la forma { style, esLocal } por compatibilidad con el patrón
// de apksuba, pero aquí esLocal siempre es false: no hay mapa offline.)
export async function getCallesStyle() {
  const style = await getLibertyStyle();
  return { style, esLocal: false };
}

// Construye el estilo híbrido de satélite: raster de Esri + etiquetas
// vectoriales (símbolos) del estilo Liberty superpuestas. Se cachea.
// Devuelve null si no hay internet (el satélite requiere conexión).
export async function getSatelliteHybridStyle() {
  if (cachedSatStyle) return cachedSatStyle;
  const base = await getLibertyStyle();
  if (!base) return null;
  cachedSatStyle = construirSatelite(base);
  return cachedSatStyle;
}

function construirSatelite(base) {
  // Conservar solo las capas de símbolos/etiquetas del estilo base.
  const symbolLayers = base.layers.filter(l => l.type === 'symbol');

  return {
    version: 8,
    name: 'Satélite Híbrido',
    glyphs: base.glyphs,
    sprite: base.sprite,
    sources: {
      'esri-satellite': {
        type: 'raster',
        tiles: [ESRI_SATELLITE_URL],
        tileSize: 256,
        maxzoom: 19,
        attribution: '&copy; Esri, Maxar, Earthstar Geographics'
      },
      openmaptiles: base.sources.openmaptiles
    },
    layers: [
      {
        id: 'esri-satellite-base',
        type: 'raster',
        source: 'esri-satellite',
        minzoom: 0,
        maxzoom: 22
      },
      ...symbolLayers
    ]
  };
}
