import { useEffect, useState } from 'react';
import { Pencil, X, Percent, BadgePercent, Plus } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';
import useConfirmacion from '../../components/Confirmacion';
import { useAuth } from '../../context/AuthContext';

const EMPTY_FORM = {
  codigo: '',
  nombre: '',
  tipo: 'PORCENTAJE',
  valor: 10,
  aplica_a: 'TODOS',
  producto_id: '',
  categoria_id: '',
  fecha_inicio: '',
  fecha_fin: '',
  activo: true,
};

export default function PromocionesPage() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'ADMIN';

  const [promos, setPromos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const { confirmar, dialogo } = useConfirmacion();

  const cargar = async () => {
    const [p, prods, cats] = await Promise.all([
      api.get('/admin/promociones'),
      api.get('/admin/productos'),
      api.get('/admin/categorias-producto'),
    ]);
    setPromos(Array.isArray(p.data) ? p.data : []);
    setProductos(Array.isArray(prods.data) ? prods.data : []);
    setCategorias(Array.isArray(cats.data) ? cats.data : []);
  };

  useEffect(() => {
    cargar().catch((e) => setErr(extractErrorMessage(e, 'No se pudieron cargar las promociones.')));
  }, []);

  const resetFormulario = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const iniciarEdicion = (promo) => {
    setMsg('');
    setErr('');
    setEditingId(promo.id);
    setForm({
      codigo: promo.codigo || '',
      nombre: promo.nombre || '',
      tipo: promo.tipo || 'PORCENTAJE',
      valor: Number(promo.valor) || 0,
      aplica_a: promo.aplica_a || 'TODOS',
      producto_id: promo.producto_id ? String(promo.producto_id) : '',
      categoria_id: promo.categoria_id ? String(promo.categoria_id) : '',
      fecha_inicio: promo.fecha_inicio ? String(promo.fecha_inicio).slice(0, 10) : '',
      fecha_fin: promo.fecha_fin ? String(promo.fecha_fin).slice(0, 10) : '',
      activo: Boolean(promo.activo),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const guardar = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    if (Number(form.valor) <= 0) {
      setErr('El valor del descuento debe ser mayor a cero.');
      return;
    }
    if (form.aplica_a === 'PRODUCTO' && !form.producto_id) {
      setErr('Selecciona el producto al que aplica el descuento.');
      return;
    }
    if (form.aplica_a === 'CATEGORIA' && !form.categoria_id) {
      setErr('Selecciona la categoría a la que aplica el descuento.');
      return;
    }

    const payload = {
      codigo: form.codigo.trim(),
      nombre: form.nombre.trim(),
      tipo: form.tipo,
      valor: Number(form.valor),
      aplica_a: form.aplica_a,
      producto_id: form.aplica_a === 'PRODUCTO' ? Number(form.producto_id) : null,
      categoria_id: form.aplica_a === 'CATEGORIA' ? Number(form.categoria_id) : null,
      fecha_inicio: form.fecha_inicio || null,
      fecha_fin: form.fecha_fin || null,
      activo: Boolean(form.activo),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/admin/promociones/${editingId}`, payload);
        setMsg(`Promoción «${payload.nombre}» actualizada.`);
      } else {
        await api.post('/admin/promociones', payload);
        setMsg(`Promoción «${payload.nombre}» creada y aplicada en el catálogo.`);
        resetFormulario();
      }
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo guardar la promoción.'));
    } finally {
      setSaving(false);
    }
  };

  const desactivar = async (promo) => {
    setMsg('');
    setErr('');
    try {
      if (promo.activo) {
        const ok = await confirmar({
          titulo: 'Desactivar promoción',
          mensaje: `¿Desactivar la promoción «${promo.nombre}»?`,
          detalle: [
            'Dejará de aplicarse en nuevas ventas.',
            'Las ventas ya registradas conservan su descuento.',
          ],
          icono: 'alerta',
          textoOk: 'Desactivar',
        });
        if (!ok) return;
        await api.delete(`/admin/promociones/${promo.id}`);
        setMsg(`Promoción «${promo.nombre}» desactivada.`);
      } else {
        await api.put(`/admin/promociones/${promo.id}`, {
          ...promo,
          activo: true,
          producto_id: promo.producto_id ?? null,
          categoria_id: promo.categoria_id ?? null,
          fecha_inicio: promo.fecha_inicio ? String(promo.fecha_inicio).slice(0, 10) : null,
          fecha_fin: promo.fecha_fin ? String(promo.fecha_fin).slice(0, 10) : null,
        });
        setMsg(`Promoción «${promo.nombre}» reactivada.`);
      }
      await cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'No se pudo cambiar el estado de la promoción.'));
    }
  };

  const etiquetaAlcance = (promo) => {
    if (promo.aplica_a === 'PRODUCTO') return promo.producto?.nombre || `Producto #${promo.producto_id}`;
    if (promo.aplica_a === 'CATEGORIA') return promo.categoria?.nombre || `Categoría #${promo.categoria_id}`;
    return 'Todo el catálogo';
  };

  const esVigente = (promo) => {
    if (!promo.activo) return false;
    const hoy = new Date().toISOString().slice(0, 10);
    if (promo.fecha_inicio && String(promo.fecha_inicio).slice(0, 10) > hoy) return false;
    if (promo.fecha_fin && String(promo.fecha_fin).slice(0, 10) < hoy) return false;
    return true;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Promociones y Descuentos</h2>
          <p style={{ fontSize: '0.84rem', color: '#64748b' }}>
            El precio con descuento se calcula en el servidor (PromocionService) y se aplica al catálogo y a las ventas.
          </p>
        </div>
        {!isAdmin && <span className="badge badge-warning">Modo Solo Lectura (SUPERVISOR)</span>}
      </div>

      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />
      {dialogo}

      <div className={isAdmin ? 'two-col' : ''}>
        <div className="table-wrap table-compact">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Promoción</th>
                <th>Descuento</th>
                <th>Aplica a</th>
                <th>Vigencia</th>
                <th>Estado</th>
                {isAdmin && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {promos.length === 0 && (
                <tr><td colSpan="7">Sin promociones registradas.</td></tr>
              )}
              {promos.map((promo) => (
                <tr key={promo.id} style={!promo.activo ? { opacity: 0.6 } : undefined}>
                  <td><code>{promo.codigo}</code></td>
                  <td><strong>{promo.nombre}</strong></td>
                  <td>
                    <span className="badge badge-promo">
                      {promo.tipo === 'PORCENTAJE' ? <Percent size={12} /> : <BadgePercent size={12} />}
                      {promo.tipo === 'PORCENTAJE' ? `${Number(promo.valor)}%` : `S/ ${Number(promo.valor).toFixed(2)}`}
                    </span>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                      {promo.tipo === 'PORCENTAJE' ? 'Porcentaje' : 'Monto fijo'}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{promo.aplica_a}</span>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{etiquetaAlcance(promo)}</div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {(promo.fecha_inicio || promo.fecha_fin)
                      ? `${promo.fecha_inicio ? String(promo.fecha_inicio).slice(0, 10) : '…'} → ${promo.fecha_fin ? String(promo.fecha_fin).slice(0, 10) : '…'}`
                      : 'Sin límite'}
                  </td>
                  <td>
                    <span className={`badge ${esVigente(promo) ? 'badge-success' : 'badge-gray'}`}>
                      {promo.activo ? (esVigente(promo) ? 'VIGENTE' : 'PROGRAMADA') : 'INACTIVA'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-info btn-sm" onClick={() => iniciarEdicion(promo)}>
                          <Pencil size={13} /> Editar
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => desactivar(promo)}>
                          {promo.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isAdmin && (
          <form onSubmit={guardar} className="card">
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{editingId ? `Editar Promoción #${editingId}` : 'Nueva Promoción'}</h3>
                {editingId && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={resetFormulario}>
                    <X size={14} /> Cancelar
                  </button>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Código *</label>
                  <input
                    className="input"
                    required
                    maxLength={40}
                    value={form.codigo}
                    onChange={(e) => setForm({ ...form, codigo: e.target.value.toUpperCase() })}
                    placeholder="ESPECIALES15"
                  />
                </div>
                <div className="form-group">
                  <label>Nombre *</label>
                  <input
                    className="input"
                    required
                    maxLength={120}
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="15% en Pizzas Especiales"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Tipo de descuento</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                  >
                    <option value="PORCENTAJE">Porcentaje (%)</option>
                    <option value="MONTO_FIJO">Monto fijo (S/)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Valor *{form.tipo === 'PORCENTAJE' ? ' (%)' : ' (S/)'}</label>
                  <input
                    className="input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={form.tipo === 'PORCENTAJE' ? 100 : undefined}
                    required
                    value={form.valor}
                    onChange={(e) => setForm({ ...form, valor: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Aplica a</label>
                <select
                  value={form.aplica_a}
                  onChange={(e) => setForm({ ...form, aplica_a: e.target.value })}
                >
                  <option value="TODOS">TODOS — todo el catálogo</option>
                  <option value="PRODUCTO">PRODUCTO — un producto puntual</option>
                  <option value="CATEGORIA">CATEGORIA — una categoría</option>
                </select>
              </div>

              {form.aplica_a === 'PRODUCTO' && (
                <div className="form-group">
                  <label>Producto *</label>
                  <select
                    required
                    value={form.producto_id}
                    onChange={(e) => setForm({ ...form, producto_id: e.target.value })}
                  >
                    <option value="">— Selecciona —</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre} — S/ {Number(p.precio).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {form.aplica_a === 'CATEGORIA' && (
                <div className="form-group">
                  <label>Categoría *</label>
                  <select
                    required
                    value={form.categoria_id}
                    onChange={(e) => setForm({ ...form, categoria_id: e.target.value })}
                  >
                    <option value="">— Selecciona —</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                <div className="form-group">
                  <label>Vigente desde</label>
                  <input
                    className="input"
                    type="date"
                    value={form.fecha_inicio}
                    onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Vigente hasta</label>
                  <input
                    className="input"
                    type="date"
                    value={form.fecha_fin}
                    onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Estado</label>
                <select
                  value={form.activo ? '1' : '0'}
                  onChange={(e) => setForm({ ...form, activo: e.target.value === '1' })}
                >
                  <option value="1">ACTIVA</option>
                  <option value="0">INACTIVA</option>
                </select>
              </div>

              <button className="btn btn-primary" type="submit" disabled={saving}>
                <Plus size={15} />
                {saving ? 'Guardando...' : editingId ? 'Actualizar Promoción' : 'Crear Promoción'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
