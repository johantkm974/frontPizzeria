import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';
import { useAuth } from '../../context/AuthContext';

export default function OrdenesCompraPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';
  const canReceive = ['ADMIN', 'ALMACENERO'].includes(user?.rol);

  const [ordenes, setOrdenes] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [insumos, setInsumos] = useState([]);
  const [proveedorId, setProveedorId] = useState('');
  const [detalles, setDetalles] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = async () => {
    const [resOc, resProv, resIns] = await Promise.all([
      api.get('/ordenes-compra'),
      api.get('/proveedores'),
      api.get('/insumos'),
    ]);
    setOrdenes(resOc.data);
    setProveedores(resProv.data);
    setInsumos(resIns.data);
    if (!proveedorId && resProv.data.length > 0) setProveedorId(String(resProv.data[0].id));
    if (detalles.length === 0 && resIns.data.length > 0) {
      setDetalles([{ insumo_id: String(resIns.data[0].id), cantidad_solicitada: 20, costo_unitario: 6.5 }]);
    }
  };

  useEffect(() => { cargar(); }, []);

  const addLine = () => {
    if (insumos.length === 0) return;
    setDetalles((prev) => [...prev, { insumo_id: String(insumos[0].id), cantidad_solicitada: 10, costo_unitario: 5.0 }]);
  };

  const updateLine = (idx, field, val) => {
    setDetalles((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: val } : d)));
  };

  const removeLine = (idx) => {
    setDetalles((prev) => prev.filter((_, i) => i !== idx));
  };

  const emitirOC = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const payload = {
        proveedor_id: Number(proveedorId),
        detalles: detalles.map((d) => ({
          insumo_id: Number(d.insumo_id),
          cantidad_solicitada: Number(d.cantidad_solicitada),
          costo_unitario: Number(d.costo_unitario),
        })),
      };
      const { data } = await api.post('/admin/ordenes-compra', payload);
      setMsg(data.message);
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al emitir Orden de Compra.'));
    }
  };

  const recibirOC = async (id) => {
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post(`/ordenes-compra/${id}/recibir`);
      setMsg(data.message);
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo recepcionar la OC.'));
    }
  };

  const anularOC = async (id) => {
    setMsg('');
    setErr('');
    try {
      const { data } = await api.patch(`/admin/ordenes-compra/${id}/anular`);
      setMsg(data.message);
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo anular la OC.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Órdenes de Compra (Abastecimiento)</h2>
        <span className="badge badge-warning">Flujo OC: EMITIDA → RECIBIDA (+Kardex)</span>
      </div>
      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />

      <div className={isAdmin ? 'two-col' : ''}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código OC</th>
                <th>Proveedor</th>
                <th>Insumos Solicitados</th>
                <th>Total Est.</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenes.map((oc) => (
                <tr key={oc.id}>
                  <td><strong>{oc.codigo_oc}</strong></td>
                  <td>{oc.proveedor?.razon_social}</td>
                  <td>
                    {oc.detalles?.map((d) => (
                      <div key={d.id}>
                        +{d.cantidad_solicitada} {d.insumo?.nombre} (S/ {Number(d.costo_unitario).toFixed(2)})
                      </div>
                    ))}
                  </td>
                  <td><strong>S/ {Number(oc.total_estimado).toFixed(2)}</strong></td>
                  <td>
                    <span className={`badge ${oc.estado === 'RECIBIDA' ? 'badge-success' : oc.estado === 'EMITIDA' ? 'badge-warning' : 'badge-danger'}`}>
                      {oc.estado}
                    </span>
                  </td>
                  <td>
                    {oc.estado === 'EMITIDA' && canReceive && (
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button className="btn btn-success btn-sm" onClick={() => recibirOC(oc.id)}>
                          <CheckCircle2 size={14} /> Recibir (+Stock)
                        </button>
                        {isAdmin && (
                          <button className="btn btn-secondary btn-sm" onClick={() => anularOC(oc.id)}>
                            Anular
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAdmin && (
          <form onSubmit={emitirOC} className="card">
            <div className="card-body">
              <h3>Emitir Nueva Orden de Compra</h3>
              <div className="form-group">
                <label>Proveedor</label>
                <select value={proveedorId} onChange={(e) => setProveedorId(e.target.value)} required>
                  {proveedores.map((p) => (
                    <option key={p.id} value={p.id}>{p.razon_social} ({p.ruc})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Insumos a solicitar</label>
                {detalles.map((det, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.7fr 0.8fr auto', gap: '0.4rem', marginBottom: '0.45rem' }}>
                    <select value={det.insumo_id} onChange={(e) => updateLine(idx, 'insumo_id', e.target.value)}>
                      {insumos.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                    </select>
                    <input className="input" type="number" min="1" value={det.cantidad_solicitada} onChange={(e) => updateLine(idx, 'cantidad_solicitada', e.target.value)} title="Cantidad" />
                    <input className="input" type="number" step="0.1" min="0.1" value={det.costo_unitario} onChange={(e) => updateLine(idx, 'costo_unitario', e.target.value)} title="Costo S/" />
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => removeLine(idx)} disabled={detalles.length === 1}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button type="button" className="btn btn-secondary btn-sm" onClick={addLine} style={{ alignSelf: 'flex-start' }}>
                  <Plus size={14} /> Agregar insumo
                </button>
              </div>

              <button className="btn btn-primary" type="submit">Emitir Orden de Compra</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
