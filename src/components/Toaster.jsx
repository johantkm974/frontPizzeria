import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

/**
 * Aviso flotante de resultado de una acción del panel (crear, editar,
 * desactivar, eliminar, reordenar, subir imagen...).
 *
 * Por qué un toast y no el `alert` de antes: el alert se pintaba en la parte
 * superior de la página, así que si guardabas desde una fila lejana o desde
 * el formulario de la derecha, el mensaje quedaba FUERA DE PANTALLA y nunca
 * se cerraba solo. Esto queda fijo en la esquina, se cierra solo
 * (3,5 s éxito / 6 s error) y anuncia el cambio a los lectores de pantalla.
 *
 * Uso:
 *   <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />
 *
 * @param {string} msg  mensaje de éxito (vacío = sin aviso)
 * @param {string} err  mensaje de error (tiene prioridad sobre msg)
 * @param {Function} onLimpiar  se llama al terminar la animación de salida,
 *                              para vaciar el estado de la página y poder
 *                              repetir el mismo mensaje en la siguiente acción
 */
export default function Toaster({ msg = '', err = '', onLimpiar }) {
  const texto = err || msg;
  const esError = Boolean(err);

  const [saliendo, setSaliendo] = useState(false);
  const limpiarRef = useRef(onLimpiar);
  limpiarRef.current = onLimpiar;

  // 1) Arranca la cuenta atrás cuando llega un mensaje (o cambia su tipo).
  useEffect(() => {
    if (!texto) {
      setSaliendo(false);
      return undefined;
    }

    setSaliendo(false);
    const espera = esError ? 6000 : 3500;
    const id = setTimeout(() => setSaliendo(true), espera);

    return () => clearTimeout(id);
  }, [texto, esError]);

  // 2) Cuando termina la animación de salida, limpia el estado de la página.
  useEffect(() => {
    if (!saliendo) return undefined;

    const id = setTimeout(() => {
      setSaliendo(false);
      if (typeof limpiarRef.current === 'function') limpiarRef.current();
    }, 260);

    return () => clearTimeout(id);
  }, [saliendo]);

  if (!texto) return null;

  return (
    <div
      className={`toaster${saliendo ? ' toaster-saliendo' : ''}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className={`toast ${esError ? 'toast-error' : 'toast-exito'}`}>
        {esError
          ? <XCircle size={18} className="toast-icono" aria-hidden="true" />
          : <CheckCircle2 size={18} className="toast-icono" aria-hidden="true" />}

        <span className="toast-texto">{texto}</span>

        <button
          type="button"
          className="toast-cerrar"
          onClick={() => setSaliendo(true)}
          aria-label="Cerrar aviso"
          title="Cerrar"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
