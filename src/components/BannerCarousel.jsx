import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';

// Respaldo editorial si la API no responde o aún no hay banners cargados.
const SLIDES = [
  {
    id: 'horno',
    kicker: 'Horno de leña · Masa artesanal',
    titulo: 'Pizzas Artesanales al Horno',
    texto:
      'Elige tu pizza del menú, paga en segundos y síguelo hasta tu puerta. Masa fermentada, ingredientes frescos y horno caliente.',
    cta: 'Ver el menú',
    href: '#menu',
    img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'stock',
    kicker: 'Stock sincronizado con el almacén',
    titulo: 'El catálogo nunca miente',
    texto:
      'Cada pizza se bloquea automáticamente cuando un insumo llega a cero. Lo que ves disponible, sí se puede cocinar hoy.',
    cta: 'Ver disponibilidad',
    href: '#menu',
    img: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=1600&q=80',
  },
  {
    id: 'seguimiento',
    kicker: 'Seguimiento en tiempo real',
    titulo: 'Del horno a tu puerta',
    texto:
      'Consulta el estado de tu compra con el código de venta: PENDIENTE, EN_HORNO, EN_CAMINO y ENTREGADO, con su historial completo.',
    cta: 'Seguir mi pedido',
    to: '/seguimiento',
    img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1600&q=80',
  },
];

export default function BannerCarousel() {
  const [slides, setSlides] = useState(SLIDES);
  const [idx, setIdx] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [rotas, setRotas] = useState({});
  const touchX = useRef(null);
  const total = slides.length;

  // Los banners los edita el admin (CRUD + imagen en Cloudinary).
  // Si la API falla o no hay banners publicables, se mantienen los de respaldo.
  useEffect(() => {
    let vivo = true;
    api.get('/banners')
      .then(({ data }) => {
        if (!vivo || !Array.isArray(data) || data.length === 0) return;
        setSlides(data.map((b) => {
          const enlace = (b.cta_enlace || '').trim();
          const esInterno = enlace.startsWith('/') || enlace.startsWith('#');
          return {
            id: `banner-${b.id}`,
            kicker: b.kicker || '',
            titulo: b.titulo,
            texto: b.texto || '',
            cta: b.cta_texto || 'Ver más',
            to: enlace && esInterno && !enlace.startsWith('#') ? enlace : null,
            href: enlace && !enlace.startsWith('/') ? enlace : '#menu',
            img: b.imagen_url,
          };
        }));
      })
      .catch(() => { /* sin conexión: se conserva el respaldo */ });
    return () => { vivo = false; };
  }, []);

  const irA = useCallback((n) => setIdx(((n % total) + total) % total), [total]);

  useEffect(() => {
    if (idx >= total) setIdx(0);
  }, [idx, total]);

  useEffect(() => {
    if (pausado) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setIdx((i) => (i + 1) % total), 6000);
    return () => window.clearInterval(timer);
  }, [pausado, total]);

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 45) irA(idx + (dx < 0 ? 1 : -1));
    touchX.current = null;
  };

  return (
    <section
      className="banner-carousel"
      aria-roledescription="carrusel"
      aria-label="Promociones de La Romana"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="banner-track" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {slides.map((s, i) => {
          const Tag = i === 0 ? 'h1' : 'h2';
          return (
            <div className="banner-slide" key={s.id} aria-hidden={i !== idx}>
              {s.img && !rotas[s.id] && (
                <img
                  className="banner-img"
                  src={s.img}
                  alt=""
                  onError={() => setRotas((r) => ({ ...r, [s.id]: true }))}
                />
              )}
              <div className="banner-shade" />
              <div className="banner-content">
                <span className="banner-kicker">{s.kicker}</span>
                <Tag className="banner-title">{s.titulo}</Tag>
                <p>{s.texto}</p>
                {s.to ? (
                  <Link to={s.to} className="btn banner-btn">
                    {s.cta} <ArrowRight size={16} />
                  </Link>
                ) : (
                  <a href={s.href} className="btn banner-btn">
                    {s.cta} <ArrowRight size={16} />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        className="banner-nav prev"
        onClick={() => irA(idx - 1)}
        aria-label="Banner anterior"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        type="button"
        className="banner-nav next"
        onClick={() => irA(idx + 1)}
        aria-label="Banner siguiente"
      >
        <ChevronRight size={20} />
      </button>

      <div className="banner-dots" role="group" aria-label="Seleccionar banner">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={`banner-dot ${i === idx ? 'active' : ''}`}
            onClick={() => irA(i)}
            aria-label={`Ir al banner ${i + 1}`}
            aria-current={i === idx}
          />
        ))}
      </div>
    </section>
  );
}
