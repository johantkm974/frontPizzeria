import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Clock } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';

const STEPS = ['PENDIENTE', 'EN_HORNO', 'EN_CAMINO', 'ENTREGADO'];

export default function TrackingPage() {
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(params.get('codigo') || 'VTA-2026-0008');
  const [venta, setVenta] = useState(null);
  const [error, setError] = useState('');

  const buscar = async (cod) => {
    if (!cod.trim()) return;
    setError('');
    setVenta(null);
    try {
      const { data } = await api.get(`/ventas/codigo/${encodeURIComponent(cod.trim())}`);
      setVenta(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Pedido no encontrado.'));
    }
  };

  useEffect(() => {
    if (params.get('codigo')) buscar(params.get('codigo'));
  }, [params]);

  const currentIdx = venta ? STEPS.indexOf(venta.estado_pedido) : -1;

  return (
    <div className="container" style={{ maxWidth: 720 }}>
      <h2 style={{ marginBottom: '1rem' }}>Seguimiento de Pedido en Tiempo Real</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          buscar(codigo);
        }}
        style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.4rem' }}
      >
        <input
          className="input"
          style={{ flex: 1 }}
          placeholder="Ingresa tu código (ej. VTA-2026-0008)"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
        />
        <button className="btn btn-primary" type="submit">
          <Search size={16} /> Buscar
        </button>
      </form>

      {error && <div className="alert alert-danger">{error}</div>}

      {venta && (
        <div className="card">
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Pedido {venta.codigo_venta}</h3>
              <span className="badge badge-info">{venta.estado_pedido}</span>
            </div>

            <div className="steps-bar">
              {STEPS.map((st, idx) => (
                <span
                  key={st}
                  className={`step-pill ${idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : ''}`}
                >
                  {st}
                </span>
              ))}
            </div>

            <div style={{ marginTop: '0.6rem', fontSize: '0.92rem' }}>
              <p><strong>Cliente:</strong> {venta.cliente?.nombre_completo} ({venta.cliente?.telefono})</p>
              <p><strong>Dirección:</strong> {venta.cliente?.direccion}</p>
              <p><strong>Pago:</strong> {venta.metodo_pago?.nombre} ({venta.estado_pago})</p>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '0.5rem 0' }} />
            <strong>Detalle del pedido:</strong>
            <ul style={{ paddingLeft: '1.25rem', fontSize: '0.9rem' }}>
              {venta.detalles?.map((d) => (
                <li key={d.id}>
                  {d.cantidad}x {d.producto?.nombre} — S/ {Number(d.subtotal).toFixed(2)}
                </li>
              ))}
            </ul>
            <p style={{ fontWeight: 800, fontSize: '1.1rem', color: '#b91c1c' }}>
              Total: S/ {Number(venta.total).toFixed(2)}
            </p>

            {venta.historial_estados?.length > 0 && (
              <>
                <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '0.5rem 0' }} />
                <strong style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Clock size={15} /> Línea de tiempo (historial_estados_pedido):
                </strong>
                <ul style={{ paddingLeft: '1.25rem', fontSize: '0.84rem', color: '#475569' }}>
                  {venta.historial_estados.map((h) => (
                    <li key={h.id}>
                      <strong>{h.estado_nuevo}</strong>
                      {h.estado_anterior ? ` (desde ${h.estado_anterior})` : ' (registro inicial)'}
                      {' — '}{new Date(h.created_at).toLocaleString('es-PE')}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
