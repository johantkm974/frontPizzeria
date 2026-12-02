import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';
import { useAuth } from '../../context/AuthContext';

export default function InsumosPage() {
  const { user } = useAuth();
  const canOperate = ['ADMIN', 'ALMACENERO'].includes(user?.rol);
  const isAdmin = user?.rol === 'ADMIN';

  const [insumos, setInsumos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [movimientos, setMovimientos] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [movForm, setMovForm] = useState({ insumo_id: '', tipo: 'ENTRADA', cantidad: 10, motivo: '' });
  const [nuevoInsumo, setNuevoInsumo] = useState({ categoria_insumo_id: '', nombre: '', unidad_medida: 'porciones', stock_actual: 10, stock_minimo: 5 });

  const cargar = async () => {
    const [resIns, resCat, resMov] = await Promise.all([
      api.get('/insumos'),
      api.get('/categorias-insumo'),
      api.get('/movimientos'),
    ]);
    setInsumos(resIns.data);
    setCategorias(resCat.data);
    setMovimientos(resMov.data);
    if (!movForm.insumo_id && resIns.data.length > 0) {
      setMovForm((f) => ({ ...f, insumo_id: String(resIns.data[0].id) }));
    }
    if (!nuevoInsumo.categoria_insumo_id && resCat.data.length > 0) {
      setNuevoInsumo((f) => ({ ...f, categoria_insumo_id: String(resCat.data[0].id) }));
    }
  };

  useEffect(() => { cargar(); }, []);

  const registrarMovimiento = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/movimientos', {
        ...movForm,
        insumo_id: Number(movForm.insumo_id),
        cantidad: Number(movForm.cantidad),
      });
      setMsg('Movimiento registrado en Kardex y auditado correctamente.');
      setMovForm((f) => ({ ...f, motivo: '' }));
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al registrar movimiento.'));
    }
  };

  const crearInsumo = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/admin/insumos', {
        ...nuevoInsumo,
        categoria_insumo_id: Number(nuevoInsumo.categoria_insumo_id),
        stock_actual: Number(nuevoInsumo.stock_actual),
        stock_minimo: Number(nuevoInsumo.stock_minimo),
      });
      setMsg('Nuevo insumo registrado en almacén.');
      setNuevoInsumo((f) => ({ ...f, nombre: '' }));
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo crear el insumo.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Almacén, Stock Mínimo y Kardex</h2>
        <span className="badge badge-info">Sincronizado con App Móvil Almacén</span>
      </div>
      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />

      <div className="two-col" style={{ marginBottom: '1.6rem' }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Insumo / Categoría</th>
                <th>Stock Actual</th>
                <th>Mínimo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {insumos.map((i) => (
                <tr key={i.id}>
                  <td>
                    <strong>{i.nombre}</strong> ({i.unidad_medida})<br />
                    <small style={{ color: '#64748b' }}>{i.categoria_insumo?.nombre}</small>
                  </td>
                  <td><strong>{i.stock_actual}</strong></td>
                  <td>{i.stock_minimo}</td>
                  <td>
                    {i.stock_actual === 0 ? (
                      <span className="badge badge-danger">AGOTADO</span>
                    ) : i.en_alerta ? (
                      <span className="badge badge-warning">STOCK BAJO</span>
                    ) : (
                      <span className="badge badge-success">ÓPTIMO</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {canOperate && (
            <form onSubmit={registrarMovimiento} className="card">
              <div className="card-body">
                <h3>Registrar Entrada / Merma</h3>
                <div className="form-group">
                  <label>Insumo</label>
                  <select value={movForm.insumo_id} onChange={(e) => setMovForm({ ...movForm, insumo_id: e.target.value })}>
                    {insumos.map((i) => (
                      <option key={i.id} value={i.id}>{i.nombre} (Actual: {i.stock_actual})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Tipo de Movimiento</label>
                  <select value={movForm.tipo} onChange={(e) => setMovForm({ ...movForm, tipo: e.target.value })}>
                    <option value="ENTRADA">ENTRADA (Abastecimiento directo)</option>
                    <option value="SALIDA_MERMA">SALIDA_MERMA (Insumo quemado/dañado)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Cantidad</label>
                  <input className="input" type="number" min="1" required value={movForm.cantidad} onChange={(e) => setMovForm({ ...movForm, cantidad: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Motivo obligatorio (auditoría)</label>
                  <input className="input" required placeholder="Ej. Reposición rápida / Masa quemada en horno" value={movForm.motivo} onChange={(e) => setMovForm({ ...movForm, motivo: e.target.value })} />
                </div>
                <button className="btn btn-primary" type="submit">Guardar Movimiento</button>
              </div>
            </form>
          )}

          {isAdmin && (
            <form onSubmit={crearInsumo} className="card">
              <div className="card-body">
                <h3>Nuevo Insumo</h3>
                <div className="form-group">
                  <label>Categoría</label>
                  <select value={nuevoInsumo.categoria_insumo_id} onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, categoria_insumo_id: e.target.value })}>
                    {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Nombre</label>
                  <input className="input" required value={nuevoInsumo.nombre} onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, nombre: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                  <div className="form-group">
                    <label>Unidad</label>
                    <input className="input" required value={nuevoInsumo.unidad_medida} onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, unidad_medida: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Inicial</label>
                    <input className="input" type="number" min="0" required value={nuevoInsumo.stock_actual} onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, stock_actual: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Mínimo</label>
                    <input className="input" type="number" min="0" required value={nuevoInsumo.stock_minimo} onChange={(e) => setNuevoInsumo({ ...nuevoInsumo, stock_minimo: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-secondary" type="submit">Registrar Insumo</button>
              </div>
            </form>
          )}
        </div>
      </div>

      <h3 style={{ marginBottom: '0.7rem' }}>Historial de Movimientos (Kardex — movimientos_almacen)</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Insumo</th>
              <th>Tipo</th>
              <th>Cant.</th>
              <th>Ant. → Nuevo</th>
              <th>Responsable</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {movimientos.map((m) => (
              <tr key={m.id}>
                <td><small>{new Date(m.created_at).toLocaleString('es-PE')}</small></td>
                <td><strong>{m.insumo?.nombre}</strong></td>
                <td>
                  <span className={`badge ${m.tipo === 'ENTRADA' ? 'badge-success' : m.tipo === 'SALIDA_MERMA' ? 'badge-danger' : 'badge-warning'}`}>
                    {m.tipo}
                  </span>
                </td>
                <td><strong>{m.tipo === 'ENTRADA' ? `+${m.cantidad}` : `-${m.cantidad}`}</strong></td>
                <td>{m.stock_anterior} → <strong>{m.stock_nuevo}</strong></td>
                <td>{m.usuario?.name || 'Sistema (Web)'}</td>
                <td>{m.motivo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
