import React, { useEffect } from 'react';
import { X, ShoppingCart, Plus, Minus, ChevronRight } from 'lucide-react';
import { useCart, closeCart, updateQuantity, removeFromCart, unitPrice } from '../lib/cart';

// Panel lateral del carrito. Vive en el layout: es el mismo en todas las páginas.
export default function CartDrawer() {
  const { cart, isOpen, cartCount, cartTotal } = useCart();

  // Bloquear scroll del fondo + cerrar con Escape
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = e => { if (e.key === 'Escape') closeCart(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [isOpen]);

  if (!isOpen) return null;

  const onProductsPage = typeof window !== 'undefined' && window.location.pathname.startsWith('/products/');

  return (
    <div className="fixed inset-0 z-[60] flex" role="dialog" aria-modal="true" aria-label="Carrito de compras">
      {/* Backdrop */}
      <div className="glam-fade fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={closeCart} />

      {/* Panel */}
      <div className="glam-slide-in relative ml-auto flex w-full max-w-md h-[100dvh] flex-col bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-pink-100 px-6 py-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-[#D2006E]" strokeWidth={1.5} />
            <h2 className="text-base font-bold text-gray-900">
              Tu carrito <span className="text-[#D2006E]">({cartCount})</span>
            </h2>
          </div>
          <button onClick={closeCart} aria-label="Cerrar carrito"
            className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-pink-50 transition-colors">
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="h-0.5 w-full bg-gradient-to-r from-[#D2006E] via-pink-400 to-purple-500" />

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cart.length === 0 ? (
            <div className="text-center mt-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mx-auto">
                <ShoppingCart size={28} className="text-pink-200" strokeWidth={1.5} />
              </div>
              <p className="text-sm text-gray-500">Tu carrito está vacío.</p>
              {onProductsPage
                ? <button onClick={closeCart} className="text-sm text-[#D2006E] underline underline-offset-2">Seguir explorando</button>
                : <a href="/products/" className="inline-block text-sm text-[#D2006E] underline underline-offset-2">Explorar productos</a>}
            </div>
          ) : (
            cart.map(item => {
              const price = unitPrice(item);
              const onSale = price < Number(item.price);
              return (
                <div key={item.id} className="flex gap-4 border-b border-pink-50 pb-5">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#FDF4F8] flex-shrink-0 border border-pink-100">
                    {item.image
                      ? <img src={item.image} alt={`${item.brand ? item.brand + ' – ' : ''}${item.name}`} className="w-full h-full object-cover" loading="lazy" />
                      : <div className="w-full h-full flex items-center justify-center text-pink-200"><ShoppingCart size={20} /></div>}
                  </div>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#D2006E] tracking-wider uppercase mb-0.5">{item.brand}</p>
                        <h3 className="text-[13px] font-semibold text-gray-900 leading-snug line-clamp-2">{item.name}</h3>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} aria-label={`Quitar ${item.name}`}
                        className="flex-shrink-0 text-gray-300 hover:text-red-400 transition-colors p-1">
                        <X size={15} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-pink-200 rounded-lg h-9 overflow-hidden">
                        <button onClick={() => updateQuantity(item.id, -1)} aria-label="Restar uno" disabled={item.quantity <= 1}
                          className="px-3 text-gray-500 hover:text-[#D2006E] hover:bg-pink-50 h-full transition-colors flex items-center disabled:opacity-30">
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-bold w-7 text-center" aria-live="polite">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} aria-label="Sumar uno"
                          className="px-3 text-gray-500 hover:text-[#D2006E] hover:bg-pink-50 h-full transition-colors flex items-center">
                          <Plus size={12} />
                        </button>
                      </div>
                      <div className="text-right">
                        <span className={`font-bold text-sm ${onSale ? 'text-[#D2006E]' : 'text-gray-900'}`}>${(price * item.quantity).toFixed(2)}</span>
                        {onSale && <span className="block text-[11px] text-gray-400 line-through">${(Number(item.price) * item.quantity).toFixed(2)}</span>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="border-t border-pink-100 p-6 space-y-4 bg-white flex-shrink-0" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500 font-medium">Subtotal</span>
              <div>
                <span className="text-2xl font-bold text-gray-900">${cartTotal.toFixed(2)}</span>
                <span className="text-sm text-gray-400 ml-1">USD</span>
              </div>
            </div>
            <a href="/checkout/" onClick={closeCart}
              className="block text-center w-full bg-[#D2006E] text-white py-4 text-sm font-bold tracking-[0.12em] uppercase hover:bg-[#E5108A] transition-colors duration-300 rounded-full shadow-lg shadow-[#D2006E]/25">
              Finalizar pedido
            </a>
            <button onClick={closeCart}
              className="w-full text-center text-sm text-gray-500 hover:text-[#D2006E] flex items-center justify-center gap-1 transition-colors">
              Seguir comprando <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
