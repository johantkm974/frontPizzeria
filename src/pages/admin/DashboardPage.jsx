import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import api from '../../services/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <p>Cargando Dashboard Gerencial...</p>;

  const { kpis, serie_semanal, insumos_alerta, ultimas_ventas } = data;
  const maxBar = Math.max(...(serie_semanal || []).map((s) => s.total), 100);

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard Gerencial</h2>
        <span className="badge badge-info">KPIs en Tiempo Real • JWT</span>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Ventas Hoy</div>
          <div className="kpi-value">{kpis.ventas_hoy}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Recaudado Hoy</div>
          <div className="kpi-value" style={{ color: '#16a34a' }}>S/ {kpis.recaudado_hoy.toFixed(2)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">En Cocina</div>
          <div className="kpi-value" style={{ color: '#2563eb' }}>{kpis.pedidos_en_cocina}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Alertas Stock</div>
          <div className="kpi-value" style={{ color: kpis.alertas_stock > 0 ? '#dc2626' : '#16a34a' }}>
            {kpis.alertas_stock}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">OC Pendientes</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{kpis.oc_pendientes}</div>
        </div>
      </div>

      {insumos_alerta.length > 0 && (
        <div className="alert alert-danger" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem' }}>
          <div>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <AlertTriangle size={17} /> ALERTAS DE STOCK MÍNIMO:
            </strong>
            {insumos_alerta.map((i) => (
              <span key={i.id} style={{ marginRight: 14, display: 'inline-block' }}>
                • <strong>{i.nombre}:</strong> {i.stock_actual}/{i.stock_minimo} {i.unidad_medida}
              </span>
            ))}
          </div>
          <Link to="/admin/ordenes-compra" className="btn btn-danger btn-sm">
            Emitir Orden de Compra
          </Link>
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.35rem' }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3>Ingresos Últimos 7 Días (S/)</h3>
            <span className="badge badge-success">Total Acumulado: S/ {kpis.recaudado_total.toFixed(2)}</span>
          </div>
          <div className="chart-bars">
            {serie_semanal?.map((item) => (
              <div key={item.fecha} className="chart-col">
                <span className="chart-val">S/ {item.total.toFixed(0)}</span>
                <div
                  className="chart-bar"
                  style={{ height: `${Math.max(8, Math.round((item.total / maxBar) * 95))}%` }}
                />
                <span className="chart-lbl">{item.dia}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="page-header" style={{ marginBottom: '0.6rem' }}>
        <h3>Ventas Realizadas Recientes</h3>
        <Link to="/admin/ventas" className="btn btn-secondary btn-sm">Ver todas →</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Cliente</th>
              <th>Pago</th>
              <th>Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {ultimas_ventas.map((v) => (
              <tr key={v.id}>
                <td><strong>{v.codigo_venta}</strong></td>
                <td>{v.cliente?.nombre_completo}</td>
                <td><span className="badge badge-success">{v.metodo_pago?.codigo}</span></td>
                <td><strong>S/ {Number(v.total).toFixed(2)}</strong></td>
                <td><span className="badge badge-info">{v.estado_pedido}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
