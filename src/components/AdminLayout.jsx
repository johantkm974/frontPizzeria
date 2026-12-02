import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  ClipboardList,
  Pizza,
  Image as ImageIcon,
  BadgePercent,
  Truck,
  Users,
  FileSearch,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.rol === 'ADMIN';
  const isSupervisor = user?.rol === 'SUPERVISOR';
  const isGerencia = isAdmin || isSupervisor;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">SIVCA ADMIN</div>
        <div style={{ fontSize: '0.82rem', color: '#94a3b8', padding: '0 0.65rem 0.9rem' }}>
          <strong style={{ color: '#f8fafc' }}>{user?.name}</strong><br />
          <span className="badge badge-info" style={{ marginTop: 4 }}>{user?.rol} • JWT</span>
        </div>

        {isGerencia && (
          <>
            <NavLink to="/admin" end className="sidebar-link">
              <LayoutDashboard size={17} /> Dashboard
            </NavLink>
            <NavLink to="/admin/ventas" className="sidebar-link">
              <ShoppingBag size={17} /> Ventas Realizadas
            </NavLink>
          </>
        )}

        <NavLink to="/admin/insumos" className="sidebar-link">
          <Package size={17} /> Almacén / Kardex
        </NavLink>

        <NavLink to="/admin/ordenes-compra" className="sidebar-link">
          <ClipboardList size={17} /> Órdenes de Compra
        </NavLink>

        {isGerencia && (
          <NavLink to="/admin/productos" className="sidebar-link">
            <Pizza size={17} /> Pizzas y Recetas
          </NavLink>
        )}

        {isGerencia && (
          <>
            <NavLink to="/admin/banners" className="sidebar-link">
              <ImageIcon size={17} /> Banners Web
            </NavLink>
            <NavLink to="/admin/promociones" className="sidebar-link">
              <BadgePercent size={17} /> Promociones
            </NavLink>
          </>
        )}

        {isAdmin && (
          <>
            <NavLink to="/admin/proveedores" className="sidebar-link">
              <Truck size={17} /> Proveedores
            </NavLink>
            <NavLink to="/admin/usuarios" className="sidebar-link">
              <Users size={17} /> Roles y Usuarios
            </NavLink>
          </>
        )}

        {isGerencia && (
          <NavLink to="/admin/auditoria" className="sidebar-link">
            <FileSearch size={17} /> Auditoría Logs
          </NavLink>
        )}

        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid #1e293b' }}>
          <a href="/" target="_blank" rel="noopener noreferrer" className="sidebar-link">
            <ExternalLink size={17} /> Ver Sitio Web
          </a>
          <button
            onClick={handleLogout}
            className="sidebar-link"
            style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: '#fca5a5' }}
          >
            <LogOut size={17} /> Cerrar Sesión
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
