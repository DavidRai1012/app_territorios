// =====================================================================
// geo.js — Utilidades geográficas del cliente
// ---------------------------------------------------------------------
// Los datos de territorios/manzanas vienen en [lat, lng]. GeoJSON usa
// [lng, lat]. Aquí se convierte y se construyen las FeatureCollection.
// =====================================================================

import { COLOR_ESTADO } from '../config/mapa';

// Cierra un anillo de coordenadas si no está cerrado.
function cerrarAnillo(r) {
  if (!r || r.length === 0) return r;
  const a = r[0], z = r[r.length - 1];
  if (a[0] === z[0] && a[1] === z[1]) return r;
  return [...r, a];
}

// Convierte un anillo [lat,lng] -> [lng,lat] y lo cierra.
function anilloAGeoJSON(anillo) {
  return cerrarAnillo(anillo.map(p => [p[1], p[0]]));
}

// Punto medio aproximado (centroide del bounding box) de un anillo en [lng,lat].
function centroBBox(anilloLngLat) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of anilloLngLat) {
    if (p[0] < x0) x0 = p[0];
    if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1];
    if (p[1] > y1) y1 = p[1];
  }
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

// FeatureCollection de polígonos de territorio, coloreados por estado.
// Cada territorio de /api/territorios: { id, numero, limites:[[lat,lng]], estado }.
export function territoriosAGeoJSON(territorios) {
  const features = territorios
    .filter(t => Array.isArray(t.limites) && t.limites.length >= 3)
    .map(t => {
      const anillo = anilloAGeoJSON(t.limites);
      return {
        type: 'Feature',
        id: t.id,
        properties: {
          id: t.id,
          numero: String(t.numero),
          estado: t.estado || 'sin_hacer',
          color: COLOR_ESTADO[t.estado] || COLOR_ESTADO.sin_hacer
        },
        geometry: { type: 'Polygon', coordinates: [anillo] }
      };
    });
  return { type: 'FeatureCollection', features };
}

// FeatureCollection de puntos de etiqueta (número del territorio).
export function etiquetasTerritoriosAGeoJSON(territorios) {
  const features = territorios
    .filter(t => Array.isArray(t.limites) && t.limites.length >= 3)
    .map(t => {
      const centro = centroBBox(anilloAGeoJSON(t.limites));
      return {
        type: 'Feature',
        id: 'lbl-' + t.id,
        properties: { id: t.id, numero: String(t.numero) },
        geometry: { type: 'Point', coordinates: centro }
      };
    });
  return { type: 'FeatureCollection', features };
}

// FeatureCollection de manzanas (polígonos), coloreadas por su estado.
// Cada manzana de /api/territorios/:id/manzanas: { id, numero, puntos:[[lat,lng]], estado, caras }.
export function manzanasAGeoJSON(manzanas) {
  const features = (manzanas || [])
    .filter(m => Array.isArray(m.puntos) && m.puntos.length >= 3)
    .map(m => ({
      type: 'Feature',
      id: m.id,
      properties: {
        id: m.id,
        numero: String(m.numero),
        estado: m.estado || 'sin_hacer',
        color: COLOR_ESTADO[m.estado] || COLOR_ESTADO.sin_hacer
      },
      geometry: { type: 'Polygon', coordinates: [anilloAGeoJSON(m.puntos)] }
    }));
  return { type: 'FeatureCollection', features };
}

// Etiquetas (número) de cada manzana en su punto interior.
export function etiquetasManzanasAGeoJSON(manzanas) {
  const features = (manzanas || [])
    .filter(m => Array.isArray(m.puntos) && m.puntos.length >= 3)
    .map(m => ({
      type: 'Feature',
      id: 'mlbl-' + m.id,
      properties: { numero: String(m.numero) },
      geometry: { type: 'Point', coordinates: centroBBox(anilloAGeoJSON(m.puntos)) }
    }));
  return { type: 'FeatureCollection', features };
}

// Aristas (caras) de una manzana como líneas, con número e índice.
// La cara i va del vértice i al i+1 (la última cierra el anillo).
// Devuelve features LineString en [lng,lat]. caraSelId resalta una.
export function carasDeManzanaAGeoJSON(manzana, caraSelId) {
  if (!manzana || !Array.isArray(manzana.puntos) || manzana.puntos.length < 3) {
    return { type: 'FeatureCollection', features: [] };
  }
  const anillo = anilloAGeoJSON(manzana.puntos); // [lng,lat], cerrado
  const caras = manzana.caras || [];
  const features = [];
  for (let i = 0; i < caras.length; i++) {
    const c = caras[i];
    const a = anillo[i];
    const b = anillo[i + 1] || anillo[0];
    if (!a || !b) continue;
    features.push({
      type: 'Feature',
      properties: {
        id: c.id,
        numero: String(c.numero),
        es_negocio: c.es_negocio ? 1 : 0,
        hecha: c.estado_normal === 'hecha' ? 1 : 0,
        sel: c.id === caraSelId ? 1 : 0
      },
      geometry: { type: 'LineString', coordinates: [a, b] }
    });
  }
  return { type: 'FeatureCollection', features };
}

// Números de cara en el punto medio de cada arista (para etiquetas).
export function numerosDeCaraAGeoJSON(manzana, caraSelId) {
  if (!manzana || !Array.isArray(manzana.puntos) || manzana.puntos.length < 3) {
    return { type: 'FeatureCollection', features: [] };
  }
  const anillo = anilloAGeoJSON(manzana.puntos);
  const caras = manzana.caras || [];
  const features = [];
  for (let i = 0; i < caras.length; i++) {
    const c = caras[i];
    const a = anillo[i];
    const b = anillo[i + 1] || anillo[0];
    if (!a || !b) continue;
    const medio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    features.push({
      type: 'Feature',
      properties: { id: c.id, numero: String(c.numero), sel: c.id === caraSelId ? 1 : 0 },
      geometry: { type: 'Point', coordinates: medio }
    });
  }
  return { type: 'FeatureCollection', features };
}

// Bounding box de un conjunto de manzanas (para encuadrar un territorio).
export function boundsManzanas(manzanas) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  let hay = false;
  for (const m of (manzanas || [])) {
    for (const p of (m.puntos || [])) {
      hay = true;
      const lng = p[1], lat = p[0];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  if (!hay) return null;
  return [[minLng, minLat], [maxLng, maxLat]];
}

// Bounding box global [[minLng,minLat],[maxLng,maxLat]] de todos los territorios.
export function boundsTerritorios(territorios) {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  let hay = false;
  for (const t of territorios) {
    for (const p of (t.limites || [])) {
      hay = true;
      const lng = p[1], lat = p[0];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  if (!hay) return null;
  return [[minLng, minLat], [maxLng, maxLat]];
}
