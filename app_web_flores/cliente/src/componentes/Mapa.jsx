import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getCallesStyle, getSatelliteHybridStyle, pickFonts } from '../mapa/mapStyleHelper';
import { territoriosAGeoJSON, etiquetasTerritoriosAGeoJSON, boundsTerritorios, manzanasAGeoJSON, etiquetasManzanasAGeoJSON, boundsManzanas, carasDeManzanaAGeoJSON, numerosDeCaraAGeoJSON } from '../mapa/geo';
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
export default function Mapa({ territorios, manzanas, baseMapType, tilt3D, onSelectTerritorio, onSelectManzana, manzanaSelId, manzanaSel, caraSelId, onSelectCara, seleccion, encuadre, menuAbierto }) {
  const contenedorRef = useRef(null);
  const mapRef = useRef(null);
  const cargadoRef = useRef(false);
  const estiloActualRef = useRef(null);
  const tipoActualRef = useRef(baseMapType);
  const [mapaListo, setMapaListo] = useState(false);
  const yaEncuadradoRef = useRef(false);

  // Mantener callbacks frescos sin re-inicializar el mapa.
  const onSelectRef = useRef(onSelectTerritorio);
  onSelectRef.current = onSelectTerritorio;
  const onSelectManzRef = useRef(onSelectManzana);
  onSelectManzRef.current = onSelectManzana;
  const onSelectCaraRef = useRef(onSelectCara);
  onSelectCaraRef.current = onSelectCara;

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

        // Click en una manzana -> abrir su menú. (La capa de manzanas está encima
        // de la de territorios, así que su click tiene prioridad.)
        map.on('click', 'manzanas-fill', (e) => {
          const f = e.features && e.features[0];
          if (f && onSelectManzRef.current) {
            onSelectManzRef.current(f.properties.id);
            e.originalEvent.stopPropagation(); // evitar que también dispare el territorio
          }
        });
        map.on('mouseenter', 'manzanas-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'manzanas-fill', () => { map.getCanvas().style.cursor = ''; });

        // Click en una arista (cara) -> seleccionar esa cara. Prioridad sobre la
        // manzana (la línea de caras está encima). Toca en móvil con margen.
        map.on('click', 'caras-line', (e) => {
          const f = e.features && e.features[0];
          if (f && onSelectCaraRef.current) {
            onSelectCaraRef.current(f.properties.id);
            e.originalEvent.stopPropagation();
          }
        });
        map.on('mouseenter', 'caras-line', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'caras-line', () => { map.getCanvas().style.cursor = ''; });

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

  // 4. Actualizar manzanas cuando cambian (carga on-demand).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current) return;
    const src = map.getSource('manzanas-src');
    const lbl = map.getSource('manzanas-lbl-src');
    if (src) src.setData(manzanasAGeoJSON(manzanas || []));
    if (lbl) lbl.setData(etiquetasManzanasAGeoJSON(manzanas || []));
  }, [manzanas, mapaListo]);

  // 4d. Ocultar el número grande de los territorios SELECCIONADOS (al hacer clic
  // en un territorio su número estorba; se ve en la barra y en el menú). Opción d.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current || !map.getLayer('territorios-num')) return;
    const sel = seleccion ? Array.from(seleccion) : [];
    // Mostrar el número solo de los territorios NO seleccionados.
    map.setFilter('territorios-num', ['!', ['in', ['get', 'id'], ['literal', sel]]]);
  }, [seleccion, mapaListo]);

  // 4c. Resaltar la manzana seleccionada.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current || !map.getLayer('manzanas-sel')) return;
    map.setFilter('manzanas-sel', ['==', ['get', 'id'], manzanaSelId || '__ninguna__']);
  }, [manzanaSelId, manzanas, mapaListo]);

  // 4e. Actualizar las caras (aristas + números) de la manzana abierta y la
  // cara resaltada. Si no hay manzana abierta, quedan vacías.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current) return;
    const src = map.getSource('caras-src');
    const num = map.getSource('caras-num-src');
    if (src) src.setData(carasDeManzanaAGeoJSON(manzanaSel, caraSelId));
    if (num) num.setData(numerosDeCaraAGeoJSON(manzanaSel, caraSelId));
  }, [manzanaSel, caraSelId, mapaListo]);

  // 4b. Resaltar los territorios seleccionados (borde de acento).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current || !map.getLayer('territorios-sel')) return;
    const ids = seleccion ? Array.from(seleccion) : [];
    map.setFilter('territorios-sel', ['in', ['get', 'id'], ['literal', ids]]);
  }, [seleccion, mapaListo]);

  // Padding de encuadre que compensa el menú abierto (RF-43): el panel va abajo
  // en móvil y a la derecha en escritorio; se deja espacio para que la geometría
  // no quede escondida tras él.
  function paddingEncuadre() {
    const base = 40;
    if (!menuAbierto) return base;
    const esMovil = window.matchMedia('(max-width: 820px)').matches;
    if (esMovil) return { top: base, left: base, right: base, bottom: Math.round(window.innerHeight * 0.45) + 20 };
    return { top: base, left: base, bottom: base, right: 340 + 20 };
  }

  // 5. Encuadre dirigido (desde "Mostrar solo este" / "Mostrar todos").
  // encuadre = { bounds: [[minLng,minLat],[maxLng,maxLat]], n } ; n fuerza el efecto.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current || !encuadre || !encuadre.bounds) return;
    map.fitBounds(encuadre.bounds, { padding: paddingEncuadre(), maxZoom: 17, duration: 800 });
  }, [encuadre, mapaListo]);

  // 5b. Al abrir el menú de una manzana, acercar a ESA manzana con contexto
  // (opción 2) y SOLO si no está ya bien visible (opción 3), evitando saltos.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cargadoRef.current) return;
    if (!manzanaSelId) return;
    const m = (manzanas || []).find(x => x.id === manzanaSelId);
    if (!m) return;
    const b = boundsManzanas([m]);
    if (!b) return;

    // (3) ¿La manzana ya se ve bien dentro del área útil (descontando el menú)?
    if (manzanaBienVisible(map, b)) return;

    // (2) Reencuadrar con contexto: maxZoom moderado para ver algo del entorno.
    map.fitBounds(b, { padding: paddingEncuadre(), maxZoom: 17.5, duration: 500 });
  }, [manzanaSelId, mapaListo]);

  // Determina si el bounding box de una manzana cabe cómodamente en el área
  // visible (restando la zona que ocupa el menú) y no es demasiado pequeña.
  function manzanaBienVisible(map, bounds) {
    const [[minLng, minLat], [maxLng, maxLat]] = bounds;
    const p1 = map.project([minLng, maxLat]); // esquina sup-izq en píxeles
    const p2 = map.project([maxLng, minLat]); // esquina inf-der en píxeles
    const w = Math.abs(p2.x - p1.x);
    const h = Math.abs(p2.y - p1.y);
    const cx = (p1.x + p2.x) / 2;
    const cy = (p1.y + p2.y) / 2;

    const cont = map.getContainer();
    const W = cont.clientWidth;
    const H = cont.clientHeight;
    const esMovil = window.matchMedia('(max-width: 820px)').matches;

    // Área útil (sin la zona del menú): abajo en móvil, derecha en escritorio.
    const areaX0 = 10, areaY0 = 10;
    const areaX1 = esMovil ? W - 10 : W - 360;
    const areaY1 = esMovil ? H - Math.round(H * 0.45) - 10 : H - 10;

    // Debe caber dentro del área útil...
    const centroDentro = cx > areaX0 && cx < areaX1 && cy > areaY0 && cy < areaY1;
    const cabe = w < (areaX1 - areaX0) * 0.95 && h < (areaY1 - areaY0) * 0.95;
    // ...y no ser diminuta (si es muy chica, conviene acercar).
    const noEsDiminuta = w > 60 && h > 60;

    return centroDentro && cabe && noEsDiminuta;
  }

  // 6. Inclinación 3D.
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

    // Borde de resaltado para territorios seleccionados (se filtra por selección).
    if (!map.getLayer('territorios-sel')) {
      map.addLayer({
        id: 'territorios-sel',
        type: 'line',
        source: 'territorios-src',
        filter: ['in', ['get', 'id'], ['literal', []]],
        paint: {
          'line-color': '#7c3aed', // morado (color de la app) para el territorio seleccionado
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 4, 20, 7],
          'line-opacity': 1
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
          // El número se oculta por completo al seleccionar el territorio (effect 4d),
          // que es más claro que atenuarlo por zoom.
        }
      });
    }

    // --- Manzanas (se cargan bajo demanda; de inicio vacías) ---
    const manzData = manzanasAGeoJSON(manzanas || []);
    const manzLbl = etiquetasManzanasAGeoJSON(manzanas || []);
    if (!map.getSource('manzanas-src')) {
      map.addSource('manzanas-src', { type: 'geojson', data: manzData });
    } else {
      map.getSource('manzanas-src').setData(manzData);
    }
    if (!map.getSource('manzanas-lbl-src')) {
      map.addSource('manzanas-lbl-src', { type: 'geojson', data: manzLbl });
    } else {
      map.getSource('manzanas-lbl-src').setData(manzLbl);
    }

    // Relleno de manzana coloreado por estado (más visible que el territorio).
    if (!map.getLayer('manzanas-fill')) {
      map.addLayer({
        id: 'manzanas-fill',
        type: 'fill',
        source: 'manzanas-src',
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.5
        }
      }, primerSimbolo);
    }
    // Borde de manzana.
    if (!map.getLayer('manzanas-line')) {
      map.addLayer({
        id: 'manzanas-line',
        type: 'line',
        source: 'manzanas-src',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 14, 1.2, 20, 2.5],
          'line-opacity': 1
        }
      }, primerSimbolo);
    }
    // Borde de resaltado de la manzana seleccionada (se filtra por su id).
    if (!map.getLayer('manzanas-sel')) {
      map.addLayer({
        id: 'manzanas-sel',
        type: 'line',
        source: 'manzanas-src',
        filter: ['==', ['get', 'id'], '__ninguna__'],
        paint: {
          'line-color': '#dda15e',
          'line-width': ['interpolate', ['linear'], ['zoom'], 14, 3, 20, 6],
          'line-opacity': 1
        }
      }, primerSimbolo);
    }

    // --- Caras de la manzana abierta (aristas + números) ---
    const carasData = carasDeManzanaAGeoJSON(manzanaSel, caraSelId);
    const carasNumData = numerosDeCaraAGeoJSON(manzanaSel, caraSelId);
    if (!map.getSource('caras-src')) {
      map.addSource('caras-src', { type: 'geojson', data: carasData });
    } else {
      map.getSource('caras-src').setData(carasData);
    }
    if (!map.getSource('caras-num-src')) {
      map.addSource('caras-num-src', { type: 'geojson', data: carasNumData });
    } else {
      map.getSource('caras-num-src').setData(carasNumData);
    }

    // Línea de cada arista; la seleccionada se resalta en dorado y más gruesa.
    if (!map.getLayer('caras-line')) {
      map.addLayer({
        id: 'caras-line',
        type: 'line',
        source: 'caras-src',
        layout: { 'line-cap': 'round' },
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'sel'], 1], '#dda15e',           // cara seleccionada: dorado
            ['==', ['get', 'hecha'], 1], '#16a34a',          // hecha: verde
            ['==', ['get', 'es_negocio'], 1], '#2563eb',     // negocio (sin hacer): azul
            '#9ca3af'                                         // sin hacer: gris
          ],
          'line-width': ['case', ['==', ['get', 'sel'], 1], 7, ['==', ['get', 'hecha'], 1], 5, 3],
          'line-opacity': 0.95
        }
      });
    }
    // Número de cada cara en el punto medio de su arista.
    if (!map.getLayer('caras-num')) {
      map.addLayer({
        id: 'caras-num',
        type: 'symbol',
        source: 'caras-num-src',
        layout: {
          'text-field': ['get', 'numero'],
          'text-font': fonts.bold,
          'text-size': ['case', ['==', ['get', 'sel'], 1], 20, 14],
          'text-allow-overlap': true,
          'text-ignore-placement': true
        },
        paint: {
          'text-color': ['case', ['==', ['get', 'sel'], 1], '#9a6a1f', '#ffffff'],
          'text-halo-color': ['case', ['==', ['get', 'sel'], 1], 'rgba(255,255,255,0.95)', 'rgba(0,0,0,0.75)'],
          'text-halo-width': 2
        }
      });
    }

    // Número de manzana (visible solo a zoom cercano, para no saturar).
    if (!map.getLayer('manzanas-num')) {
      map.addLayer({
        id: 'manzanas-num',
        type: 'symbol',
        source: 'manzanas-lbl-src',
        minzoom: 15,
        layout: {
          'text-field': ['get', 'numero'],
          'text-font': fonts.reg,
          'text-size': ['interpolate', ['linear'], ['zoom'], 15, 11, 19, 16],
          'text-allow-overlap': false
        },
        paint: {
          'text-color': esSat ? '#ffffff' : '#1f2937',
          'text-halo-color': esSat ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.9)',
          'text-halo-width': 1.6
        }
      });
    }
  }
}
