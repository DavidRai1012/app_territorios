import React from 'react';
import './MenuManzana.css';

// Etiqueta y color legibles del estado agregado.
const ESTADO_INFO = {
  sin_hacer: { texto: 'Sin hacer', color: '#9ca3af' },
  parcial:   { texto: 'En progreso', color: '#eab308' },
  completo:  { texto: 'Completa', color: '#16a34a' }
};

// Menú de una manzana (panel inferior en móvil / lateral en escritorio).
// D.1: muestra cabecera, botón Completar, lista de caras y Deshacer.
// La escritura real (marcar caras / completar) se conecta en D.3.
// Props:
//   manzana: { id, numero, estado, caras:[{id,indice,numero,estado_normal,es_negocio,estado_negocio}] }
//   territorioNumero: número del territorio al que pertenece
//   caraSelId: id de la cara resaltada (para marcar la fila activa)
//   onCerrar(): cerrar el menú
//   onSelectCara(caraId): resaltar una cara (D.2)
//   onToggleCara(caraId): marcar/desmarcar una cara (D.3)
//   onCompletar(): completar toda la manzana (D.3)
export default function MenuManzana({ manzana, territorioNumero, caraSelId, onCerrar, onSelectCara, onToggleCara, onCompletar }) {
  if (!manzana) return null;

  const info = ESTADO_INFO[manzana.estado] || ESTADO_INFO.sin_hacer;
  const caras = manzana.caras || [];
  const hechas = caras.filter(c => c.estado_normal === 'hecha').length;

  return (
    <div className="menu-manzana">
      <div className="mm-handle" />

      <header className="mm-cabecera">
        <div>
          <h2 className="mm-titulo">Manzana {manzana.numero}</h2>
          <span className="mm-sub">
            Territorio {territorioNumero} ·{' '}
            <span className="mm-estado" style={{ color: info.color }}>● {info.texto}</span>{' '}
            ({hechas}/{caras.length} caras)
          </span>
        </div>
        <button className="mm-cerrar" onClick={onCerrar} aria-label="Cerrar menú">✕</button>
      </header>

      <button className="mm-completar" onClick={onCompletar}>
        Completar manzana
      </button>

      <ul className="mm-caras">
        {caras.map(c => {
          const hecha = c.estado_normal === 'hecha';
          const activa = c.id === caraSelId;
          return (
            <li key={c.id}>
              <button
                className={'mm-cara' + (activa ? ' activa' : '')}
                onClick={() => onSelectCara && onSelectCara(c.id)}
              >
                <span className="mm-cara-num">Cara {c.numero}</span>
                <span className="mm-cara-estado" style={{ color: hecha ? '#16a34a' : '#9ca3af' }}>
                  {hecha ? '● Hecha' : '○ Sin hacer'}
                </span>
                {c.es_negocio && <span className="mm-negocio" title="Cara de negocio">negocio</span>}
                <span
                  className="mm-toggle"
                  role="button"
                  tabIndex={0}
                  onClick={(e) => { e.stopPropagation(); onToggleCara && onToggleCara(c.id); }}
                >
                  {hecha ? 'Desmarcar' : 'Marcar'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
