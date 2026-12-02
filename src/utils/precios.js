/**
 * Helpers de precio para la UI.
 *
 * El precio a cobrar lo define SIEMPRE el servidor (PromocionService).
 * El navegador solo muestra lo que la API devuelve:
 *   - precio_final: lo que se cobra hoy (con promoción aplicada o sin ella)
 *   - precio_lista: precio antes del descuento (null cuando no hay promo)
 *   - descuento_pct: porcentaje redondeado a 1 decimal
 *
 * `precio` se mantiene como alias de precio_lista por compatibilidad.
 */

export function precioCobrar(p) {
  if (!p) return 0;
  const final = p.precio_final ?? p.precio ?? 0;
  return Number(final) || 0;
}

export function precioLista(p) {
  if (!p) return 0;
  return Number(p.precio_lista ?? p.precio ?? 0) || 0;
}

export function tieneDescuento(p) {
  return precioLista(p) - precioCobrar(p) > 0.009;
}

export function pctDescuento(p) {
  if (!p) return 0;
  if (p.descuento_pct != null) return Number(p.descuento_pct) || 0;
  const lista = precioLista(p);
  if (lista <= 0) return 0;
  return Math.round(((lista - precioCobrar(p)) / lista) * 1000) / 10;
}

export const soles = (valor) => `S/ ${Number(valor || 0).toFixed(2)}`;
