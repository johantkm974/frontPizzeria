import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AdminLayout from './components/AdminLayout';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/web/HomePage';
import CheckoutPage from './pages/web/CheckoutPage';
import TrackingPage from './pages/web/TrackingPage';

import LoginPage from './pages/admin/LoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import VentasPage from './pages/admin/VentasPage';
import InsumosPage from './pages/admin/InsumosPage';
import OrdenesCompraPage from './pages/admin/OrdenesCompraPage';
import ProductosPage from './pages/admin/ProductosPage';
import BannersPage from './pages/admin/BannersPage';
import PromocionesPage from './pages/admin/PromocionesPage';
import ProveedoresPage from './pages/admin/ProveedoresPage';
import UsuariosRolesPage from './pages/admin/UsuariosRolesPage';
import AuditoriaPage from './pages/admin/AuditoriaPage';

function PublicLayout({ children }) {
  return (
    <div className="public-shell">
      <Navbar />
      <main className="public-main">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Sitio Web Público (Clientes) */}
      <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
      <Route path="/checkout" element={<PublicLayout><CheckoutPage /></PublicLayout>} />
      <Route path="/seguimiento" element={<PublicLayout><TrackingPage /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />

      {/* Panel Administrativo (JWT + RBAC) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={['ADMIN', 'SUPERVISOR', 'ALMACENERO']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          index
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="ventas"
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <VentasPage />
            </ProtectedRoute>
          }
        />
        <Route path="insumos" element={<InsumosPage />} />
        <Route path="ordenes-compra" element={<OrdenesCompraPage />} />
        <Route
          path="banners"
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <BannersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="promociones"
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <PromocionesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="productos"
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <ProductosPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="proveedores"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <ProveedoresPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="usuarios"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <UsuariosRolesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="auditoria"
          element={
            <ProtectedRoute roles={['ADMIN', 'SUPERVISOR']}>
              <AuditoriaPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
