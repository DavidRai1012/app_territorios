import React, { useState, useEffect } from 'react';
import Mapa from './componentes/Mapa';
import { STORAGE_KEYS } from './config/mapa';
import './App.css';

export default function App() {
  const [territorios, setTerritorios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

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
            {cargando ? 'Cargando…' : `${territorios.length} territorios · ${completos} completos`}
          </span>
        </div>
        <div className="acciones">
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
          baseMapType={baseMapType}
          tilt3D={tilt3D}
          onSelectTerritorio={(id) => console.log('Territorio seleccionado:', id)}
        />
      </main>
    </div>
  );
}
