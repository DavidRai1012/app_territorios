import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Mapa from './componentes/Mapa';
import MenuManzana from './componentes/MenuManzana';
import { STORAGE_KEYS } from './config/mapa';
import { boundsManzanas, boundsTerritorios } from './mapa/geo';
import './App.css';

export default function App() {
  const [territorios, setTerritorios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // Manzanas cargadas en el mapa (de los territorios seleccionados). Vacío al inicio.
  const [manzanas, setManzanas] = useState([]);
  // Conjunto de IDs de territorios cuyos límites/manzanas están resaltados.
  // Normalmente 0 o 1 territorio; con "Mostrar todos" contiene todos.
  const [seleccion, setSeleccion] = useState(() => new Set());
  // Si estamos mostrando todas las manzanas ("Mostrar todos").
  const [mostrandoTodos, setMostrandoTodos] = useState(false);
  // Manzana seleccionada para abrir su menú (D.1). Guardamos su id.
  const [manzanaSelId, setManzanaSelId] = useState(null);
  // Cara resaltada dentro de la manzana abierta (D.2). Guardamos su id.
  const [caraSelId, setCaraSelId] = useState(null);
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

  // Socket.IO: recibir cambios de otros dispositivos y repintarlos en vivo.
  useEffect(() => {
    const socket = io({ path: '/socket.io' });
    socket.on('progreso:actualizado', (data) => {
      if (data.manzana) {
        setManzanas(prev => prev.map(m => m.id === data.manzana.id
          ? { ...m, estado: data.manzana.estado, caras: data.manzana.caras }
          : m));
      }
      if (data.territorio) {
        setTerritorios(prev => prev.map(t => t.id === data.territorio.id
          ? { ...t, estado: data.territorio.estado }
          : t));
      }
    });
    return () => socket.close();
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

  // Clic en un territorio: "Mostrar solo este" (reemplaza la selección).
  function clicTerritorio(id) {
    setMostrandoTodos(false);
    const next = new Set([id]);
    setSeleccion(next);
    cargarManzanasDe(next);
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

  // Manzana seleccionada (objeto completo, de las ya cargadas) y su territorio.
  const manzanaSel = manzanas.find(m => m.id === manzanaSelId) || null;
  const territorioDeManzana = manzanaSel
    ? (territorios.find(t => t.id === manzanaSel.territorio_id) || {}).numero
    : null;

  // Aplica al estado local la respuesta del servidor (manzana + territorio
  // actualizados), para repintar colores de caras, manzana y territorio.
  function aplicarActualizacion(data) {
    if (data.manzana) {
      setManzanas(prev => prev.map(m => m.id === data.manzana.id
        ? { ...m, estado: data.manzana.estado, caras: data.manzana.caras }
        : m));
    }
    if (data.territorio) {
      setTerritorios(prev => prev.map(t => t.id === data.territorio.id
        ? { ...t, estado: data.territorio.estado }
        : t));
    }
  }

  // Marcar/desmarcar una cara (toggle estado_normal).
  function toggleCara(caraId) {
    if (!manzanaSel) return;
    const cara = (manzanaSel.caras || []).find(c => c.id === caraId);
    if (!cara) return;
    const nuevo = cara.estado_normal === 'hecha' ? 'sin_hacer' : 'hecha';
    fetch(`/api/caras/${encodeURIComponent(caraId)}/estado`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: nuevo })
    })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(aplicarActualizacion)
      .catch(err => { setError('No se pudo marcar la cara: ' + err.message); setTimeout(() => setError(null), 2500); });
  }

  // Completar manzana: marcar todas sus caras normales como hechas.
  function completarManzana() {
    if (!manzanaSel) return;
    fetch(`/api/manzanas/${encodeURIComponent(manzanaSel.id)}/completar`, { method: 'POST' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(aplicarActualizacion)
      .catch(err => { setError('No se pudo completar la manzana: ' + err.message); setTimeout(() => setError(null), 2500); });
  }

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
                  : `${territorios.length} territorios · ${completos} completos`}
          </span>
        </div>
        <div className="acciones">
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
          onSelectManzana={(id) => { setManzanaSelId(id); setCaraSelId(null); }}
          manzanaSelId={manzanaSelId}
          manzanaSel={manzanaSel}
          caraSelId={caraSelId}
          onSelectCara={(id) => setCaraSelId(id)}
          menuAbierto={!!manzanaSel}
          seleccion={seleccion}
          encuadre={encuadre}
        />
        {manzanaSel && (
          <MenuManzana
            manzana={manzanaSel}
            territorioNumero={territorioDeManzana}
            caraSelId={caraSelId}
            onCerrar={() => { setManzanaSelId(null); setCaraSelId(null); verSoloTerritorios(); }}
            onSelectCara={(id) => setCaraSelId(id)}
            onToggleCara={toggleCara}
            onCompletar={completarManzana}
          />
        )}
      </main>
    </div>
  );
}
