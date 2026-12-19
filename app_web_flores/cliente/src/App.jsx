import React, { useState, useEffect, useRef } from 'react';
import Mapa from './componentes/Mapa';
import { STORAGE_KEYS } from './config/mapa';
import { boundsManzanas, boundsTerritorios } from './mapa/geo';
import './App.css';

export default function App() {
  const [territorios, setTerritorios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Manzanas cargadas en el mapa (de los territorios seleccionados). Vacío al inicio.
  const [manzanas, setManzanas] = useState([]);
  // Conjunto de IDs de territorios seleccionados (C.3: selección múltiple).
  const [seleccion, setSeleccion] = useState(() => new Set());
  // Modo "añadir": cuando está activo, cada clic suma/quita de la selección.
  const [modoAnadir, setModoAnadir] = useState(false);
  // Si estamos mostrando todas las manzanas ("Mostrar todos").
  const [mostrandoTodos, setMostrandoTodos] = useState(false);
  // Orden de encuadre para el mapa: { bounds, n }. n se incrementa para re-disparar.
  const [encuadre, setEncuadre] = useState(null);
  const encuadreN = useRef(0);
  function pedirEncuadre(bounds) {
    if (!bounds) return;
    encuadreN.current += 1;
    setEncuadre({ bounds, n: encuadreN.current });
  }

  // Capa base: 'calles' | 'sat' (preferencia local del dispositivo).
  const [baseMapType, setBaseMapType] = useState(
    () => localStorage.getItem(STORAGE_KEYS.MAP_STYLE) || 'calles'
  );
  // Inclinación 3D (preferencia local).
  const [tilt3D, setTilt3D] = useState(() => {
    const v = localStorage.getItem(STORAGE_KEYS.MAP_TILT);
    return v !== null ? v === 'true' : true;
  });

  // Cargar los 37 territorios al iniciar.
  useEffect(() => {
    let activo = true;
    fetch('/api/territorios')
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(data => {
        if (!activo) return;
        setTerritorios(data.territorios || []);
        setCargando(false);
      })
      .catch(err => {
        if (!activo) return;
        setError('No se pudieron cargar los territorios: ' + err.message);
        setCargando(false);
      });
    return () => { activo = false; };
  }, []);

  // Carga las manzanas de un conjunto de IDs de territorio y encuadra en ellas.
  // Una petición por territorio en paralelo (a esta escala es suficiente).
  function cargarManzanasDe(ids) {
    const lista = Array.from(ids);
    if (lista.length === 0) { setManzanas([]); return; }
    Promise.all(lista.map(id =>
      fetch(`/api/territorios/${encodeURIComponent(id)}/manzanas`)
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(d => d.manzanas || [])
    ))
      .then(grupos => {
        const ms = grupos.flat();
        setManzanas(ms);
        const b = boundsManzanas(ms) || boundsTerritorios(territorios.filter(t => ids.has(t.id)));
        pedirEncuadre(b);
      })
      .catch(err => setError('No se pudieron cargar las manzanas: ' + err.message));
  }

  // Clic en un territorio. Si "modo añadir" está activo, suma/quita de la
  // selección; si no, selecciona solo ese ("Mostrar solo este").
  function clicTerritorio(id) {
    setMostrandoTodos(false);
    setSeleccion(prev => {
      const next = new Set(modoAnadir ? prev : []);
      if (next.has(id)) next.delete(id); else next.add(id);
      cargarManzanasDe(next);
      return next;
    });
  }

  // "Mostrar todos": cargar las manzanas de TODOS los territorios (RF-04).
  function mostrarTodos() {
    setMostrandoTodos(true);
    setSeleccion(new Set(territorios.map(t => t.id)));
    fetch('/api/manzanas')
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(data => {
        setManzanas(data.manzanas || []);
        pedirEncuadre(boundsTerritorios(territorios));
      })
      .catch(err => setError('No se pudieron cargar todas las manzanas: ' + err.message));
  }

  // Limpiar selección: volver a la vista inicial (solo territorios, sin manzanas).
  function verSoloTerritorios() {
    setMostrandoTodos(false);
    setSeleccion(new Set());
    setManzanas([]);
    pedirEncuadre(boundsTerritorios(territorios));
  }

  function cambiarBase() {
    const siguiente = baseMapType === 'calles' ? 'sat' : 'calles';
    setBaseMapType(siguiente);
    localStorage.setItem(STORAGE_KEYS.MAP_STYLE, siguiente);
  }

  function alternar3D() {
    const v = !tilt3D;
    setTilt3D(v);
    localStorage.setItem(STORAGE_KEYS.MAP_TILT, String(v));
  }

  const completos = territorios.filter(t => t.estado === 'completo').length;

  return (
    <div className="app-root">
      <header className="barra-superior">
        <div className="marca">
          <h1>Territorios Flores</h1>
          <span className="sub">
            {cargando
              ? 'Cargando…'
              : mostrandoTodos
                ? `Todos · ${manzanas.length} manzanas`
                : seleccion.size === 1
                  ? `Territorio ${(territorios.find(t => seleccion.has(t.id)) || {}).numero || ''} · ${manzanas.length} manzanas`
                  : seleccion.size > 1
                    ? `${seleccion.size} territorios · ${manzanas.length} manzanas`
                    : `${territorios.length} territorios · ${completos} completos`}
          </span>
        </div>
        <div className="acciones">
          <button
            className={'pill' + (modoAnadir ? ' activo' : '')}
            onClick={() => setModoAnadir(v => !v)}
            title="Modo añadir: al activarlo, cada clic suma o quita territorios de la selección"
          >
            {modoAnadir ? 'Añadiendo…' : '＋ Añadir'}
          </button>
          {(seleccion.size > 0 || mostrandoTodos) ? (
            <button
              className="pill"
              onClick={verSoloTerritorios}
              title="Limpiar la selección y volver a la vista de territorios"
            >
              Vista general
            </button>
          ) : (
            <button
              className="pill"
              onClick={mostrarTodos}
              title="Cargar y mostrar las manzanas de todos los territorios"
            >
              Mostrar todos
            </button>
          )}
          <button className="pill" onClick={cambiarBase} title="Cambiar mapa base">
            {baseMapType === 'calles' ? 'Calles' : 'Satélite'}
          </button>
          <button className={'pill' + (tilt3D ? ' activo' : '')} onClick={alternar3D} title="Inclinación 3D">
            3D
          </button>
        </div>
      </header>

      <main className="area-mapa">
        {error && <div className="aviso-error">{error}</div>}
        <Mapa
          territorios={territorios}
          manzanas={manzanas}
          baseMapType={baseMapType}
          tilt3D={tilt3D}
          onSelectTerritorio={clicTerritorio}
          seleccion={seleccion}
          encuadre={encuadre}
        />
      </main>
    </div>
  );
}
