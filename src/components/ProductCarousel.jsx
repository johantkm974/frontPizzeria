import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { precioCobrar, precioLista, tieneDescuento, pctDescuento, soles } from '../utils/precios';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80';

export default function ProductCarousel({ productos }) {
  const trackRef = useRef(null);
  const [rotas, setRotas] = useState({});
  const { addToCart } = useCart();

  // Promociones primero: el descuento es lo más visible del carrusel.
  const destacados = (productos || [])
    .filter((p) => p.disponible)
    .slice()
    .sort((a, b) => (pctDescuento(b) - pctDescuento(a)) || a.id - b.id)
    .slice(0, 8);

  const mover = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 560), behavior: 'smooth' });
  };

  if (destacados.length < 2) return null;

  return (
    <section className="carousel-section" aria-label="Los más pedidos">
      <div className="carousel-head">
        <div>
          <h2>Los Más Pedidos</h2>
          <p>Selección de la casa con stock sincronizado en tiempo real</p>
        </div>
        <div className="carousel-arrows">
          <button type="button" className="carousel-arrow" onClick={() => mover(-1)} aria-label="Ver anteriores">
            <ChevronLeft size={18} />
          </button>
          <button type="button" className="carousel-arrow" onClick={() => mover(1)} aria-label="Ver siguientes">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="carousel-track" ref={trackRef}>
        {destacados.map((p) => (
          <article className="promo-card" key={p.id}>
            {!rotas[p.id] && (
              <img
                src={p.imagen_url || FALLBACK_IMG}
                alt={p.nombre}
                loading="lazy"
                onError={() => setRotas((r) => ({ ...r, [p.id]: true }))}
              />
            )}
            <div className="promo-body">
              <span className="promo-cat">{p.categoria}</span>
              <h3>{p.nombre}</h3>
              <div className="promo-foot">
                <span className="promo-price">
                  {tieneDescuento(p) ? (
                    <>
                      <s className="price-old">{soles(precioLista(p))}</s>{' '}
                      <strong className="price-final">{soles(precioCobrar(p))}</strong>
                    </>
                  ) : (
                    soles(precioCobrar(p))
                  )}
                </span>
                <button type="button" className="btn btn-sm promo-btn" onClick={() => addToCart(p)}>
                  <Plus size={14} /> Agregar
                </button>
              </div>
              {tieneDescuento(p) && (
                <span className="badge badge-promo promo-badge">
                  -{pctDescuento(p)}% · {p.promocion || 'Oferta'}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
