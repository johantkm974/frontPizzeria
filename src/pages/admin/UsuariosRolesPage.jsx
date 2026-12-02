import { useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../../services/api';
import Toaster from '../../components/Toaster';

export default function UsuariosRolesPage() {
  const [roles, setRoles] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [form, setForm] = useState({ rol_id: '', name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const cargar = async () => {
    const [r, u] = await Promise.all([api.get('/admin/roles'), api.get('/admin/usuarios')]);
    setRoles(r.data);
    setUsuarios(u.data);
    if (!form.rol_id && r.data.length > 0) setForm((f) => ({ ...f, rol_id: String(r.data[0].id) }));
  };

  useEffect(() => { cargar(); }, []);

  const crearUsuario = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/admin/usuarios', { ...form, rol_id: Number(form.rol_id) });
      setMsg('Usuario creado con rol RBAC y registrado en auditoría.');
      setForm((f) => ({ ...f, name: '', email: '', password: '' }));
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al crear usuario.'));
    }
  };

  const toggleActivo = async (u) => {
    setMsg('');
    setErr('');
    try {
      await api.put(`/admin/usuarios/${u.id}`, { activo: !u.activo });
      setMsg(`Estado de ${u.name} actualizado.`);
      cargar();
    } catch (error) {
      setErr(extractErrorMessage(error, 'Error al actualizar estado.'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>Gestión de Usuarios y Roles (RBAC + JWT)</h2>
      </div>
      <Toaster msg={msg} err={err} onLimpiar={() => { setMsg(''); setErr(''); }} />

      <div className="kpi-grid" style={{ marginBottom: '1.3rem' }}>
        {roles.map((r) => (
          <div key={r.id} className="kpi-card">
            <div className="kpi-label">Rol {r.nombre} ({r.users_count} usuarios)</div>
            <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 6 }}>{r.descripcion}</div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.rol?.nombre === 'ADMIN' ? 'badge-purple' : u.rol?.nombre === 'SUPERVISOR' ? 'badge-info' : 'badge-warning'}`}>
                      {u.rol?.nombre}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${u.activo ? 'badge-success' : 'badge-danger'}`}>
                      {u.activo ? 'ACTIVO' : 'INACTIVO'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => toggleActivo(u)}>
                      {u.activo ? 'Desactivar' : 'Activar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={crearUsuario} className="card">
          <div className="card-body">
            <h3>Nuevo Usuario Interno</h3>
            <div className="form-group">
              <label>Rol RBAC</label>
              <select value={form.rol_id} onChange={(e) => setForm({ ...form, rol_id: e.target.value })}>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Nombre completo</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Correo institucional</label>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Contraseña (mín. 6 caracteres)</label>
              <input className="input" type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button className="btn btn-primary" type="submit">Crear Usuario</button>
          </div>
        </form>
      </div>
    </div>
  );
}
