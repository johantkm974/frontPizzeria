import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Trash2, RotateCcw, ShieldAlert } from 'lucide-react';

/**
 * Modal de confirmación con el diseño de la página.
 *
 * Sustituye a `window.confirm()`, que es un cuadro del NAVEGADOR
 * ("localhost:4173 dice"): no hereda los colores, tipografía ni radios del
 * sitio y se ve ajeno al panel. Este diálogo usa las mismas variables CSS
 * (--surface, --border, --radius, .btn) que el resto del admin.
 *
 * Uso:
 *   const { confirmar, dialogo } = useConfirmacion();
 *
 *   const ok = await confirmar({
 *     titulo: 'Eliminar banner',
 *     mensaje: '¿Eliminar el banner «X»?',
 *     detalle: ['Se borra de la BD.', 'Esta acción no se puede deshacer.'],
 *     peligro: true,          // botón rojo destrucción (por defecto)
 *     textoOk: 'Eliminar',
 *   });
 *   if (!ok) return;
 *
 *   return (<>{dialogo} …</>);   // renderizar SIEMPRE (es null si no hay pregunta)
 *
 * Escape y el clic en el fondo cancelan; el foco queda dentro del diálogo.
 */

const ICONOS = {
  peligro: Trash2,
  alerta: AlertTriangle,
  info: ShieldAlert,
  restaurar: RotateCcw,
};

export default function useConfirmacion() {
  const [pregunta, setPregunta] = useState(null);
  const resolverRef = useRef(null);

  const confirmar = useCallback((opciones) => new Promise((resolver) => {
    resolverRef.current = resolver;
    setPregunta(opciones);
  }), []);

  const responder = useCallback((valor) => {
    const r = resolverRef.current;
    resolverRef.current = null;
    setPregunta(null);
    if (typeof r === 'function') r(valor);
  }, []);

  // Escape = cancelar, mientras haya un diálogo abierto.
  useEffect(() => {
    if (!pregunta) return undefined;
    const alPulsar = (e) => { if (e.key === 'Escape') responder(false); };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [pregunta, responder]);

  const dialogo = pregunta
    ? <Dialogo opciones={pregunta} onResponder={responder} />
    : null;

  return { confirmar, dialogo };
}

function Dialogo({ opciones, onResponder }) {
  const {
    titulo = 'Confirmar acción',
    mensaje = '',
    detalle = [],
    textoOk = 'Aceptar',
    textoCancelar = 'Cancelar',
    peligro = true,
    icono = peligro ? 'peligro' : 'alerta',
  } = opciones;

  const Icono = ICONOS[icono] || ICONOS.alerta;
  const btnOk = useRef(null);

  // El foco arranca en el botón de Aceptar para poder confirmar con Enter.
  useEffect(() => { btnOk.current?.focus(); }, []);

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onResponder(false); }}
    >
      <div
        className="modal-caja"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        aria-describedby="modal-cuerpo"
      >
        <header className="modal-head">
          <span className={`modal-icono ${peligro ? 'es-peligro' : 'es-info'}`}>
            <Icono size={18} aria-hidden="true" />
          </span>
          <h3 id="modal-titulo">{titulo}</h3>
        </header>

        <div id="modal-cuerpo" className="modal-cuerpo">
          <p className="modal-mensaje">{mensaje}</p>
          {detalle.length > 0 && (
            <ul className="modal-detalle">
              {detalle.map((linea) => <li key={linea}>{linea}</li>)}
            </ul>
          )}
        </div>

        <footer className="modal-pie">
          <button type="button" className="btn btn-secondary" onClick={() => onResponder(false)}>
            {textoCancelar}
          </button>
          <button
            ref={btnOk}
            type="button"
            className={`btn ${peligro ? 'btn-danger' : 'btn-success'}`}
            onClick={() => onResponder(true)}
          >
            {textoOk}
          </button>
        </footer>
      </div>
    </div>
  );
}
