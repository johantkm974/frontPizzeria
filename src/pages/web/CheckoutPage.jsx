import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { precioCobrar, precioLista, tieneDescuento, pctDescuento, soles } from '../../utils/precios';

const STEPS = ['PENDIENTE', 'EN_HORNO', 'EN_CAMINO', 'ENTREGADO'];

export default function CheckoutPage() {
  const { items, updateQty, clearCart, totalPrice } = useCart();
  const [metodos, setMetodos] = useState([]);
  const [form, setForm] = useState({
    cliente_nombre: '',
    cliente_telefono: '',
    cliente_direccion: '',
    metodo_pago_id: '',
    simular_resultado: 'APROBADO',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [comprobante, setComprobante] = useState(null);

  useEffect(() => {
    api.get('/metodos-pago').then(({ data }) => {
      setMetodos(data);
      if (data.length > 0) {
        setForm((f) => ({ ...f, metodo_pago_id: String(data[0].id) }));
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        ...form,
        metodo_pago_id: Number(form.metodo_pago_id),
        items: items.map((i) => ({ producto_id: i.id, cantidad: i.cantidad })),
      };
      const { data } = await api.post('/ventas', payload);
      setComprobante(data.venta);
      clearCart();
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo procesar la compra.'));
    } finally {
      setLoading(false);
    }
  };

  if (comprobante) {
    return (
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '2rem' }}>
            <CheckCircle2 size={54} color="#16a34a" style={{ margin: '0 auto' }} />
            <h2 style={{ color: '#166534' }}>¡Compra Confirmada!</h2>
            <p style={{ color: '#475569' }}>
              Transacción ACID ejecutada: venta registrada, stock de receta descontado en Kardex y evento auditado.
            </p>
            <div className="alert alert-success" style={{ marginTop: '0.8rem' }}>
              Comprobante de Seguimiento: <strong>{comprobante.codigo_venta}</strong>
            </div>
            <div style={{ textAlign: 'left', margin: '0.8rem 0', fontSize: '0.92rem' }}>
              <p><strong>Cliente:</strong> {comprobante.cliente?.nombre_completo}</p>
              <p><strong>Dirección:</strong> {comprobante.cliente?.direccion}</p>
              <p><strong>Método de pago:</strong> {comprobante.metodo_pago?.nombre} ({comprobante.estado_pago})</p>
              <p><strong>Total pagado:</strong> S/ {Number(comprobante.total).toFixed(2)}</p>
              <div className="steps-bar">
                {STEPS.map((st) => (
                  <span key={st} className={`step-pill ${comprobante.estado_pedido === st ? 'current' : ''}`}>
                    {st}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'center', marginTop: '1rem' }}>
              <Link to={`/seguimiento?codigo=${comprobante.codigo_venta}`} className="btn btn-primary">
                Seguir mi pedido
              </Link>
              <Link to="/" className="btn btn-secondary">Volver al menú</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h2>Finalizar Pedido — Checkout Simulado</h2>
        <span className="badge badge-success">Transacción ACID + Lock FOR UPDATE</span>
      </div>

      {items.length === 0 ? (
        <div className="card">
          <div className="card-body">
            <p>Tu carrito está vacío.</p>
            <Link to="/" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
              Ver catálogo de pizzas
            </Link>
          </div>
        </div>
      ) : (
        <div className="two-col">
          <form onSubmit={handleSubmit} className="card">
            <div className="card-body">
              <h3>Datos de Entrega y Pago</h3>
              {error && <div className="alert alert-danger">{error}</div>}

              <div className="form-group">
                <label>Nombre completo</label>
                <input
                  className="input"
                  required
                  value={form.cliente_nombre}
                  onChange={(e) => setForm({ ...form, cliente_nombre: e.target.value })}
                  placeholder="Ej. Andrea Torres Paredes"
                />
              </div>

              <div className="form-group">
                <label>Teléfono / WhatsApp</label>
                <input
                  className="input"
                  required
                  value={form.cliente_telefono}
                  onChange={(e) => setForm({ ...form, cliente_telefono: e.target.value })}
                  placeholder="Ej. 991223344"
                />
              </div>

              <div className="form-group">
                <label>Dirección de entrega</label>
                <input
                  className="input"
                  required
                  value={form.cliente_direccion}
                  onChange={(e) => setForm({ ...form, cliente_direccion: e.target.value })}
                  placeholder="Ej. Av. Mariátegui Mz. B Lt. 12, Huaycán"
                />
              </div>

              <div className="form-group">
                <label>Método de pago simulado</label>
                <select
                  value={form.metodo_pago_id}
                  onChange={(e) => setForm({ ...form, metodo_pago_id: e.target.value })}
                  required
                >
                  {metodos.map((m) => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Escenario de simulación (RN-01 para demostración)</label>
                <select
                  value={form.simular_resultado}
                  onChange={(e) => setForm({ ...form, simular_resultado: e.target.value })}
                >
                  <option value="APROBADO">APROBADO — Registra venta y descuenta stock ACID</option>
                  <option value="RECHAZADO">RECHAZADO — Retorna HTTP 422 sin descontar stock</option>
                </select>
              </div>

              <button className="btn btn-primary" type="submit" disabled={loading}>
                <CreditCard size={17} />
                {loading ? 'Validando transacción...' : `Confirmar Pago — S/ ${totalPrice.toFixed(2)}`}
              </button>
            </div>
          </form>

          <div className="card">
            <div className="card-body">
              <h3>Resumen del Carrito</h3>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid #e2e8f0',
                    paddingBottom: '0.6rem',
                  }}
                >
                  <div>
                    <strong>{item.nombre}</strong>
                    <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      {tieneDescuento(item) ? (
                        <>
                          <s>{soles(precioLista(item))}</s>{' '}
                          <strong style={{ color: '#b91c1c' }}>{soles(precioCobrar(item))}</strong> c/u
                        </>
                      ) : (
                        `${soles(precioCobrar(item))} c/u`
                      )}{' '}
                      (máx. {item.stock_disponible})
                      {tieneDescuento(item) && (
                        <span className="badge badge-promo" style={{ marginLeft: 6 }}>
                          -{pctDescuento(item)}%{item.promocion ? ` · ${item.promocion}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateQty(item.id, -1)}>
                      {item.cantidad === 1 ? <Trash2 size={14} /> : '-'}
                    </button>
                    <strong>{item.cantidad}</strong>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateQty(item.id, 1)}>
                      +
                    </button>
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 800, marginTop: '0.5rem' }}>
                <span>TOTAL</span>
                <span style={{ color: '#b91c1c' }}>S/ {totalPrice.toFixed(2)}</span>
              </div>
              <small style={{ display: 'block', color: '#64748b', marginTop: '0.35rem' }}>
                Descuentos vigentes aplicados. El importe final lo confirma el servidor al registrar la venta.
              </small>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
