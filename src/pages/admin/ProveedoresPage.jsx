import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';

export default function ProveedoresPage() {
  const [proveedores, setProveedores] = useState([]);
  const [form, setForm] = useState({ razon_social: '', ruc: '', telefono: '', contacto: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = () => api.get('/proveedores').then((res) => setProveedores(res.data));
  useEffect(() => { cargar(); }, []);

  const crear = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/admin/proveedores', form);
      setMsg('Proveedor registrado correctamente.');
      setForm({ razon_social: '', ruc: '', telefono: '', contacto: '' });
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al registrar proveedor.'));
    }
  };

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Directorio de Proveedores</h2>
      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />
      <div className="two-col">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Razón Social</th>
                <th>RUC</th>
                <th>Teléfono</th>
                <th>Contacto</th>
              </tr>
            </thead>
            <tbody>
              {proveedores.map((p) => (
                <tr key={p.id}>
                  <td><strong>{p.razon_social}</strong></td>
                  <td>{p.ruc}</td>
                  <td>{p.telefono}</td>
                  <td>{p.contacto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={crear} className="card">
          <div className="card-body">
            <h3>Nuevo Proveedor</h3>
            <div className="form-group">
              <label>Razón Social</label>
              <input className="input" required value={form.razon_social} onChange={(e) => setForm({ ...form, razon_social: e.target.value })} />
            </div>
            <div className="form-group">
              <label>RUC (11 dígitos únicos)</label>
              <input className="input" required maxLength={11} minLength={11} value={form.ruc} onChange={(e) => setForm({ ...form, ruc: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Teléfono</label>
              <input className="input" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Contacto</label>
              <input className="input" value={form.contacto} onChange={(e) => setForm({ ...form, contacto: e.target.value })} />
            </div>
            <button className="btn btn-primary" type="submit">Registrar Proveedor</button>
          </div>
        </form>
      </div>
    </div>
  );
}
