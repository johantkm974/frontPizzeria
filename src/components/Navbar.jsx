import { Link } from 'react-router-dom';
import { Pizza, ShoppingCart, Search, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { totalItems } = useCart();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <Pizza size={25} />
          <span>LA ROMANA</span>
        </Link>
        <nav className="nav-links">
          <Link to="/" className="nav-link">Menú</Link>
          <Link to="/seguimiento" className="nav-link">
            <Search size={15} /> Seguimiento
          </Link>
          <Link to="/checkout" className="btn btn-primary btn-sm">
            <ShoppingCart size={15} /> Carrito ({totalItems})
          </Link>
          <Link to="/login" className="nav-link" title="Acceso Administrativo JWT">
            <ShieldCheck size={16} /> Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
