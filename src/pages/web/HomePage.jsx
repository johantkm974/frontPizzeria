import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80';

export default function HomePage() {
  const [categorias, setCategorias] = useState([]);
  const [productos, setProductos] = useState([]);
  const [catActiva, setCatActiva] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const { addToCart, totalItems, totalPrice } = useCart();

  const cargarCatalogo = () => {
    setLoading(true);
    api.get('/catalogo')
      .then(({ data }) => {
        setCategorias(data.categorias || []);
        setProductos(data.productos || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { cargarCatalogo(); }, []);

  const visibles = catActiva === 'ALL'
    ? productos
    : productos.filter((p) => String(p.categoria_id) === String(catActiva));

  return (
    <div className="container">
      <section className="hero">
        <div>
          <h1>Pizzas Artesanales al Horno</h1>
          <p>
            Stock calculado en vivo a partir de los insumos reales del almacén. Si un ingrediente llega a cero,
            la pizza se bloquea automáticamente para evitar quiebres de stock.
          </p>
        </div>
        {totalItems > 0 && (
          <Link to="/checkout" className="btn" style={{ background: '#fff', color: '#991b1b' }}>
            <ShoppingCart size={18} />
            Ir a pagar ({totalItems}) — S/ {totalPrice.toFixed(2)}
          </Link>
        )}
      </section>

      <div className="page-header" style={{ marginBottom: '0.8rem' }}>
        <h2>Menú Disponible Hoy</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="badge badge-success">Sincronizado con API Laravel</span>
          <button className="btn btn-secondary btn-sm" onClick={cargarCatalogo}>
            <RefreshCw size={14} /> Actualizar stock
          </button>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${catActiva === 'ALL' ? 'active' : ''}`} onClick={() => setCatActiva('ALL')}>
          Todos
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            className={`tab ${String(catActiva) === String(c.id) ? 'active' : ''}`}
            onClick={() => setCatActiva(c.id)}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Cargando catálogo en tiempo real...</p>
      ) : (
        <div className="grid-products">
          {visibles.map((p) => (
            <article key={p.id} className="card" style={{ opacity: p.disponible ? 1 : 0.78 }}>
              <img
                src={p.imagen_url || FALLBACK_IMG}
                alt={p.nombre}
                loading="lazy"
                className="product-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_IMG;
                }}
              />
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.4rem' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      {p.categoria}
                    </div>
                    <h3 style={{ fontSize: '1.05rem' }}>{p.nombre}</h3>
                  </div>
                  {p.disponible ? (
                    <span className={`badge ${p.stock_disponible <= 5 ? 'badge-warning' : 'badge-success'}`}>
                      <CheckCircle2 size={12} /> Stock: {p.stock_disponible}
                    </span>
                  ) : (
                    <span className="badge badge-danger">
                      <XCircle size={12} /> Agotado
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '0.86rem', color: '#64748b', flex: 1 }}>
                  {p.disponible ? p.descripcion : (p.motivo_agotado || 'Bloqueada por falta de insumos en almacén.')}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
                  <span className="price" style={!p.disponible ? { color: '#64748b' } : undefined}>
                    S/ {Number(p.precio).toFixed(2)}
                  </span>
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!p.disponible}
                    onClick={() => addToCart(p)}
                  >
                    <ShoppingCart size={14} /> {p.disponible ? 'Agregar' : 'Sin stock'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
