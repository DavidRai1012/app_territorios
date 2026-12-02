import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getCallesStyle, getSatelliteHybridStyle, pickFonts } from '../mapa/mapStyleHelper';
import { territoriosAGeoJSON, etiquetasTerritoriosAGeoJSON, boundsTerritorios } from '../mapa/geo';
import { MAPA_CENTRO, MAPA_ZOOM_INICIAL, MAPA_ZOOM_MIN, MAPA_ZOOM_MAX, PITCH_3D } from '../config/mapa';

// Estilo de respaldo (fondo liso) si no hay internet para el mapa base.
const ESTILO_RESPALDO = {
  version: 8,
  sources: {},
  layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#eceaf2' } }]
};

// Resuelve el estilo base según el tipo pedido. Nunca devuelve vacío.
async function resolverEstilo(tipo) {
  if (tipo === 'sat') {
    const sat = await getSatelliteHybridStyle();
    if (sat) return { style: sat, tipo: 'sat' };
  }
  const r = await getCallesStyle();
  return { style: r.style || ESTILO_RESPALDO, tipo: 'calles' };
}

// Componente del mapa. Dibuja los 37 territorios coloreados por estado.
// Props:
//   territorios: array de /api/territorios
//   baseMapType: 'calles' | 'sat'
//   tilt3D: boolean (inclinación 3D)
//   onSelectTerritorio: (id) => void
export default function Mapa({ territorios, baseMapType, tilt3D, onSelectTerritorio }) {
  const contenedorRef = useRef(null);
  const mapRef = useRef(null);
  const cargadoRef = useRef(false);
  const estiloActualRef = useRef(null);
  const tipoActualRef = useRef(baseMapType);
  const [mapaListo, setMapaListo] = useState(false);
  const yaEncuadradoRef = useRef(false);

  // Mantener callback fresco sin re-inicializar el mapa.
  const onSelectRef = useRef(onSelectTerritorio);
  onSelectRef.current = onSelectTerritorio;

  // 1. Inicializar el mapa una sola vez.
  useEffect(() => {
    if (!contenedorRef.current) return;
    let cancelado = false;

    (async () => {
      const r = await resolverEstilo(baseMapType);
      if (cancelado || !contenedorRef.current) return;
      estiloActualRef.current = r.style;
      tipoActualRef.current = r.tipo;

      const map = new maplibregl.Map({
        container: contenedorRef.current,
        style: r.style,
        center: MAPA_CENTRO,
        zoom: MAPA_ZOOM_INICIAL,
        minZoom: MAPA_ZOOM_MIN,
        maxZoom: MAPA_ZOOM_MAX,
        pitch: tilt3D ? PITCH_3D : 0,
        attributionControl: false
      });
      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

      map.on('load', () => {
        mapRef.current = map;
        cargadoRef.current = true;
        montarCapasTerritorios(map, tipoActualRef.current);

        // Click en un territorio -> seleccionar.
        map.on('click', 'territorios-fill', (e) => {
          const f = e.features && e.features[0];
          if (f && onSelectRef.current) onSelectRef.current(f.properties.id);
        });
        map.on('mouseenter', 'territorios-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'territorios-fill', () => { map.getCanvas().style.cursor = ''; });

        setMapaListo(true);
      });
    })();

    return () => {
      cancelado = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        cargadoRef.current = false;
      }
    };
  }, []);

  // 2. Cambio de estilo base (calles <-> satélite).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current) return;
    (async () => {
      const r = await resolverEstilo(baseMapType);
      if (r.style === estiloActualRef.current) return;
      estiloActualRef.current = r.style;
      tipoActualRef.current = r.tipo;
      map.setStyle(r.style, { diff: false });
      map.once('style.load', () => montarCapasTerritorios(map, r.tipo));
    })();
  }, [baseMapType, mapaListo]);

  // 3. Actualizar datos de territorios cuando cambian.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current) return;
    const src = map.getSource('territorios-src');
    const lbl = map.getSource('territorios-lbl-src');
    if (src) src.setData(territoriosAGeoJSON(territorios));
    if (lbl) lbl.setData(etiquetasTerritoriosAGeoJSON(territorios));

    // Encuadre inicial una sola vez, cuando ya hay datos.
    if (!yaEncuadradoRef.current && territorios.length > 0) {
      const b = boundsTerritorios(territorios);
      if (b) {
        map.fitBounds(b, { padding: 40, maxZoom: 16, duration: 800 });
        yaEncuadradoRef.current = true;
      }
    }
  }, [territorios, mapaListo]);

  // 4. Inclinación 3D.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: tilt3D ? PITCH_3D : 0, duration: 500 });
  }, [tilt3D]);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div ref={contenedorRef} style={{ position: 'absolute', inset: 0 }} />
    </div>
  );

  // -----------------------------------------------------------------
  // Monta fuentes y capas de territorios (se llama al cargar y al cambiar estilo)
  // -----------------------------------------------------------------
  function montarCapasTerritorios(map, tipo) {
    const datos = territoriosAGeoJSON(territorios);
    const etiquetas = etiquetasTerritoriosAGeoJSON(territorios);

    if (!map.getSource('territorios-src')) {
      map.addSource('territorios-src', { type: 'geojson', data: datos });
    } else {
      map.getSource('territorios-src').setData(datos);
    }
    if (!map.getSource('territorios-lbl-src')) {
      map.addSource('territorios-lbl-src', { type: 'geojson', data: etiquetas });
    } else {
      map.getSource('territorios-lbl-src').setData(etiquetas);
    }

    const style = map.getStyle();
    const fonts = pickFonts(style);
    const primerSimbolo = (style.layers?.find(l => l.type === 'symbol') || {}).id;
    const esSat = tipo === 'sat';

    // Relleno coloreado por estado.
    if (!map.getLayer('territorios-fill')) {
      map.addLayer({
        id: 'territorios-fill',
        type: 'fill',
        source: 'territorios-src',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0.35, 17, 0.18]
        }
      }, primerSimbolo);
    }

    // Borde.
    if (!map.getLayer('territorios-line')) {
      map.addLayer({
        id: 'territorios-line',
        type: 'line',
        source: 'territorios-src',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 2, 20, 3.5],
          'line-opacity': 0.95
        }
      }, primerSimbolo);
    }

    // Número del territorio centrado.
    if (!map.getLayer('territorios-num')) {
      map.addLayer({
        id: 'territorios-num',
        type: 'symbol',
        source: 'territorios-lbl-src',
        layout: {
          'text-field': ['get', 'numero'],
          'text-font': fonts.bold,
          'text-size': ['interpolate', ['linear'], ['zoom'], 12, 14, 16, 22, 20, 30],
          'text-allow-overlap': true,
          'text-ignore-placement': true
        },
        paint: {
          'text-color': esSat ? '#ffffff' : '#251f2e',
          'text-halo-color': esSat ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.95)',
          'text-halo-width': 2.2
        }
      });
    }
  }
}
