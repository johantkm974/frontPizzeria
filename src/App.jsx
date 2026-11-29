import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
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
import ProveedoresPage from './pages/admin/ProveedoresPage';
import UsuariosRolesPage from './pages/admin/UsuariosRolesPage';
import AuditoriaPage from './pages/admin/AuditoriaPage';

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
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
