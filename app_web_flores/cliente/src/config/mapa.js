// =====================================================================
// config/mapa.js — Constantes del mapa para App Web Flores
// ---------------------------------------------------------------------
// Adaptado de apksuba. Diferencia clave: app web flores NO usa el mapa
// offline (PMTiles): es una app web que siempre tiene internet. Por eso
// aquí no hay URLs locales de PMTiles ni estilo local.
// =====================================================================

// Estilo base de calles (OpenFreeMap Liberty, vector, sin API key).
export const LIBERTY_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// Capa raster de satélite (Esri World Imagery).
export const ESRI_SATELLITE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

// Centro aproximado de la zona de trabajo (Suba, Bogotá).
export const MAPA_CENTRO = [-74.102, 4.746];
export const MAPA_ZOOM_INICIAL = 13.5;
export const MAPA_ZOOM_MIN = 10;
export const MAPA_ZOOM_MAX = 22;

// Inclinación (pitch) cuando el 3D está activo.
export const PITCH_3D = 45;

// Paleta de colores distintivos para territorios (evita que vecinos repitan).
export const TERRITORY_PALETTE = [
  '#7c3aed', '#0ea5e9', '#f97316', '#16a34a', '#e11d48',
  '#ca8a04', '#0d9488', '#c026d3', '#2563eb', '#65a30d',
  '#d97706', '#ec4899', '#8b5cf6', '#14b8a6'
];

// Colores de estado (ADR-002): gris / amarillo / verde.
export const COLOR_ESTADO = {
  sin_hacer: '#9ca3af', // gris
  parcial:   '#eab308', // amarillo
  completo:  '#16a34a'  // verde
};

// Claves de almacenamiento local (preferencias del dispositivo, no datos).
export const STORAGE_KEYS = {
  MAP_STYLE: 'flores_map_style',
  MAP_TILT: 'flores_map_tilt'
};
