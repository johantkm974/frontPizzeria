import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../services/api';

const IS_DEV = import.meta.env.DEV;

export default function LoginPage() {
  const [email, setEmail] = useState(IS_DEV ? 'admin@laromana.pe' : '');
  const [password, setPassword] = useState(IS_DEV ? 'admin123' : '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(user.rol === 'ALMACENERO' ? '/admin/insumos' : '/admin');
    } catch (err) {
      setError(extractErrorMessage(err, 'Credenciales inválidas.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 440, marginTop: '2.5rem' }}>
      <form onSubmit={handleSubmit} className="card">
        <div className="card-body" style={{ padding: '1.8rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '0.6rem' }}>
            <ShieldCheck size={42} color="#b91c1c" />
            <h2>Acceso Administrativo (JWT)</h2>
            <p style={{ fontSize: '0.85rem', color: '#64748b' }}>SIVCA — Pizzería Artesanal La Romana</p>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}

          <div className="form-group">
            <label>Correo institucional</label>
            <input
              className="input"
              type="email"
              required
              placeholder="correo@laromana.pe"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Contraseña</label>
            <input
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Validando JWT...' : 'Iniciar Sesión'}
          </button>

          {IS_DEV && (
            <div
              style={{
                fontSize: '0.78rem',
                color: '#475569',
                marginTop: '0.8rem',
                background: '#f8fafc',
                padding: '0.7rem',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
              }}
            >
              <strong>Cuentas locales de prueba (solo visibles en desarrollo):</strong>
              <br />• <strong>ADMIN:</strong> admin@laromana.pe / admin123
              <br />• <strong>SUPERVISOR:</strong> supervisor@laromana.pe / supervisor123
              <br />• <strong>ALMACENERO:</strong> almacen@laromana.pe / almacen123
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
