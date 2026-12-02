import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';

const ESTADOS = ['PENDIENTE', 'EN_HORNO', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'];

export default function VentasPage() {
  const [ventas, setVentas] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [buscar, setBuscar] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = () => {
    const params = {};
    if (filtro) params.estado_pedido = filtro;
    if (buscar.trim()) params.buscar = buscar.trim();
    api.get('/admin/ventas', { params }).then((res) => setVentas(res.data));
  };

  useEffect(() => { cargar(); }, [filtro]);

  const cambiarEstado = async (id, estado_pedido) => {
    setMsg('');
    setErr('');
    try {
      await api.patch(`/admin/ventas/${id}/estado`, { estado_pedido });
      setMsg('Estado actualizado y guardado en historial_estados_pedido y auditoria_sistema.');
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo cambiar el estado.'));
    }
  };

  const totalRecaudado = ventas.reduce((acc, v) => acc + Number(v.total), 0);

  return (
    <div>
      <div className="page-header">
        <h2>Ventas Realizadas ({ventas.length}) — S/ {totalRecaudado.toFixed(2)}</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            className="input"
            placeholder="Buscar código o cliente..."
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && cargar()}
          />
          <button className="btn btn-secondary btn-sm" onClick={cargar}>Filtrar</button>
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
      </div>

      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Código / Fecha</th>
              <th>Cliente y Dirección</th>
              <th>Detalle de Productos</th>
              <th>Método Pago</th>
              <th>Total</th>
              <th>Estado Pedido</th>
            </tr>
          </thead>
          <tbody>
            {ventas.map((v) => (
              <tr key={v.id}>
                <td>
                  <strong>{v.codigo_venta}</strong><br />
                  <small style={{ color: '#64748b' }}>{new Date(v.created_at).toLocaleString('es-PE')}</small>
                </td>
                <td>
                  <strong>{v.cliente?.nombre_completo}</strong><br />
                  <small style={{ color: '#64748b' }}>{v.cliente?.telefono} • {v.cliente?.direccion}</small>
                </td>
                <td>
                  {v.detalles?.map((d) => (
                    <div key={d.id}>{d.cantidad}x {d.producto?.nombre} (S/ {Number(d.subtotal).toFixed(2)})</div>
                  ))}
                </td>
                <td><span className="badge badge-success">{v.metodo_pago?.codigo}</span></td>
                <td><strong>S/ {Number(v.total).toFixed(2)}</strong></td>
                <td>
                  <select
                    value={v.estado_pedido}
                    disabled={['ENTREGADO', 'CANCELADO'].includes(v.estado_pedido)}
                    onChange={(e) => cambiarEstado(v.id, e.target.value)}
                  >
                    {ESTADOS.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
