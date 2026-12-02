import { createContext, useContext, useEffect, useState } from 'react';
import { precioCobrar } from '../utils/precios';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('sivca_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('sivca_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (producto) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === producto.id);
      if (existing) {
        if (existing.cantidad >= producto.stock_disponible) return prev;
        return prev.map((i) =>
          i.id === producto.id ? { ...i, cantidad: i.cantidad + 1, stock_disponible: producto.stock_disponible } : i
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setItems((prev) =>
      prev
        .map((i) => {
          if (i.id !== id) return i;
          const next = i.cantidad + delta;
          if (next > i.stock_disponible) return i;
          return { ...i, cantidad: next };
        })
        .filter((i) => i.cantidad > 0)
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((acc, i) => acc + i.cantidad, 0);
  // El total usa el precio final que calculó el servidor (con promo aplicada).
  const totalPrice = items.reduce((acc, i) => acc + precioCobrar(i) * i.cantidad, 0);

  return (
    <CartContext.Provider
      value={{ items, addToCart, updateQty, clearCart, totalItems, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
