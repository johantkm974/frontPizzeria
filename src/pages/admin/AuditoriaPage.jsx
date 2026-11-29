import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function AuditoriaPage() {
  const [logs, setLogs] = useState([]);
  const [entidad, setEntidad] = useState('');

  const cargar = () => {
    api.get('/admin/auditoria', { params: entidad ? { entidad } : {} })
      .then((res) => setLogs(res.data));
  };

  useEffect(() => { cargar(); }, [entidad]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Bitácora de Auditoría del Sistema (auditoria_sistema)</h2>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Registro inmutable (append-only) con snapshots JSON de valores anteriores/nuevos e IP de origen.
          </p>
        </div>
        <select value={entidad} onChange={(e) => setEntidad(e.target.value)}>
          <option value="">Todas las entidades</option>
          <option value="ventas">ventas</option>
          <option value="insumos">insumos</option>
          <option value="ordenes_compra">ordenes_compra</option>
          <option value="productos">productos</option>
          <option value="proveedores">proveedores</option>
          <option value="users">users</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Fecha / Hora</th>
              <th>Usuario / Rol</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>Datos Anteriores</th>
              <th>Datos Nuevos (JSON)</th>
              <th>IP Origen</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td><small>{new Date(l.created_at).toLocaleString('es-PE')}</small></td>
                <td>
                  <strong>{l.usuario?.name || 'Sistema (Web)'}</strong><br />
                  {l.usuario?.rol && <span className="badge badge-gray">{l.usuario.rol.nombre}</span>}
                </td>
                <td><span className="badge badge-purple">{l.accion}</span></td>
                <td><code>{l.entidad}{l.registro_id ? ` #${l.registro_id}` : ''}</code></td>
                <td>
                  {l.datos_anteriores ? (
                    <div className="json-box">{JSON.stringify(l.datos_anteriores, null, 2)}</div>
                  ) : (
                    <small style={{ color: '#94a3b8' }}>—</small>
                  )}
                </td>
                <td>
                  {l.datos_nuevos ? (
                    <div className="json-box">{JSON.stringify(l.datos_nuevos, null, 2)}</div>
                  ) : (
                    <small style={{ color: '#94a3b8' }}>—</small>
                  )}
                </td>
                <td><code>{l.ip_origen || '127.0.0.1'}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
