import { Link } from 'react-router-dom';
import { Clock, Facebook, Instagram, Mail, MapPin, Phone, Pizza, Twitter } from 'lucide-react';

// ⚠️ Datos de ejemplo del negocio. Reemplazar con la información real
// (dirección, teléfono, correo y horario de la pizzería).
const CONTACTO = {
  direccion: 'Av. Principal 123, Huaycán',
  telefono: '+51 999 000 000',
  correo: 'pedidos@laromana.pe',
  horario: 'Lunes a domingo — 11:00 a 23:00',
};

const ENLACES = [
  { to: '/', label: 'Menú disponible' },
  { to: '/seguimiento', label: 'Seguimiento de pedido' },
  { to: '/checkout', label: 'Carrito y pago' },
  { to: '/login', label: 'Acceso administrativo' },
];

const SISTEMA = [
  'Stock en vivo desde el almacén',
  'Bloqueo automático por insumos',
  'Transacción ACID con auditoría',
  'Historial de estados del pedido',
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="footer-brand">
            <Pizza size={22} />
            <span>LA ROMANA</span>
          </div>
          <p>
            Pizzería Artesanal La Romana S.A.C. Pide online y sigue tu pedido en tiempo real, desde el horno
            hasta tu puerta.
          </p>
          <div className="footer-social">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
              <Facebook size={16} />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <Instagram size={16} />
            </a>
            <a href="https://twitter.com" target="_blank" rel="noreferrer" aria-label="Twitter">
              <Twitter size={16} />
            </a>
          </div>
        </div>

        <div>
          <h4>Navegación</h4>
          <ul>
            {ENLACES.map((e) => (
              <li key={e.to}>
                <Link to={e.to}>{e.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Por qué La Romana</h4>
          <ul>
            {SISTEMA.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Contacto</h4>
          <ul className="footer-contact">
            <li>
              <MapPin size={15} className="footer-icon" />
              <span>{CONTACTO.direccion}</span>
            </li>
            <li>
              <Phone size={15} className="footer-icon" />
              <span>{CONTACTO.telefono}</span>
            </li>
            <li>
              <Mail size={15} className="footer-icon" />
              <span>{CONTACTO.correo}</span>
            </li>
            <li>
              <Clock size={15} className="footer-icon" />
              <span>{CONTACTO.horario}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <span>© {new Date().getFullYear()} Pizzería Artesanal La Romana S.A.C.</span>
          <span>SIVCA · Catálogo sincronizado con la API Laravel</span>
        </div>
      </div>
    </footer>
  );
}
