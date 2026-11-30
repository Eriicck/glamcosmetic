// ── Carrito compartido entre páginas ───────────────────────
// En Astro cada página es independiente: el carrito vive en este "store"
// y se guarda en localStorage, así el contador y el panel son iguales en todas las rutas.
import { atom, computed, onMount } from 'nanostores';
import { useStore } from '@nanostores/react';
import { useSyncExternalStore } from 'react';

const CART_KEY = 'glam_cart';

export const $cart     = atom([]);
export const $cartOpen = atom(false);
export const $cartReady = atom(false); // true cuando ya se leyó localStorage

// Precio que realmente se cobra (respeta ofertas)
export const unitPrice = p => {
  const price = Number(p.price) || 0;
  const offer = Number(p.offerPrice);
  return p.inOffer && offer > 0 && offer < price ? offer : price;
};

export const $cartCount = computed($cart, c => c.reduce((s, i) => s + i.quantity, 0));
export const $cartTotal = computed($cart, c => c.reduce((s, i) => s + unitPrice(i) * i.quantity, 0));

// Se carga desde localStorage recién en el navegador (evita diferencias con el HTML pre-generado)
onMount($cart, () => {
  try { $cart.set(JSON.parse(localStorage.getItem(CART_KEY)) || []); } catch { /* sin storage */ }
  $cartReady.set(true);
  const unsub = $cart.listen(v => { try { localStorage.setItem(CART_KEY, JSON.stringify(v)); } catch { /* */ } });
  // Sincroniza si el carrito cambia en otra pestaña
  const onStorage = e => { if (e.key === CART_KEY) { try { $cart.set(JSON.parse(e.newValue) || []); } catch { /* */ } } };
  window.addEventListener('storage', onStorage);
  return () => { unsub(); window.removeEventListener('storage', onStorage); };
});

export function addToCart(product, quantity = 1) {
  const cart = $cart.get();
  const existing = cart.find(i => i.id === product.id);
  $cart.set(existing
    ? cart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + quantity } : i)
    : [...cart, { ...product, quantity }]);
  $cartOpen.set(true);
}
export const updateQuantity = (id, delta) =>
  $cart.set($cart.get().map(i => i.id === id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
export const removeFromCart = id => $cart.set($cart.get().filter(i => i.id !== id));
export const clearCart      = () => $cart.set([]);
export const openCart       = () => $cartOpen.set(true);
export const closeCart      = () => $cartOpen.set(false);

// Hook práctico para los componentes React
export function useCart() {
  const cart      = useStore($cart);
  const isOpen    = useStore($cartOpen);
  const cartCount = useStore($cartCount);
  const cartTotal = useStore($cartTotal);
  const ready     = useStore($cartReady);
  return { cart, isOpen, cartCount, cartTotal, ready };
}

// true recién después de que React terminó de "activar" el componente.
// Sirve para mostrar datos del navegador (como el contador del carrito) sin chocar con el HTML generado.
const noopSubscribe = () => () => {};
export function useHydrated() {
  // false en el HTML generado y durante la activación; true después, en el navegador
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
