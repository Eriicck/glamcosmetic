import React from 'react';
import { ShoppingCart, Plus } from 'lucide-react';
import { addToCart, unitPrice } from '../lib/cart';
import { productUrl } from '../lib/slug';

const money = n => `$${Number(n || 0).toFixed(2)}`;

// Tarjeta de producto: la foto y el nombre llevan a la página del producto;
// el botón agrega al carrito sin salir de la lista.
export default function ProductCard({ product, index = 0 }) {
  const price    = unitPrice(product);
  const hasOffer = price < Number(product.price);
  const pct      = hasOffer ? Math.round((1 - price / Number(product.price)) * 100) : 0;
  const href     = productUrl(product);
  const inStock  = product.stock !== false;
  const add = e => { e.preventDefault(); e.stopPropagation(); if (inStock) addToCart(product, 1); };

  return (
    <article className={`glam-reveal glam-reveal-d${(index % 4) + 1} group flex flex-col`}>
      <div className="relative overflow-hidden rounded-card bg-[#FDF4F8] mb-3 ring-1 ring-pink-100/70 group-hover:shadow-xl group-hover:shadow-pink-200/40 transition-shadow duration-500" style={{ aspectRatio: '4/5' }}>
        <a href={href} aria-label={`Ver ${product.name}`} className="absolute inset-0">
          {product.image
            ? <img src={product.image} alt={`${product.brand ? product.brand + ' – ' : ''}${product.name}`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"/>
            : <span className="w-full h-full flex items-center justify-center text-gray-300"><ShoppingCart size={32} strokeWidth={1}/></span>}
          <span className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"/>
        </a>
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {hasOffer && <span className="text-[11px] font-bold bg-[#D2006E] text-white px-2 py-0.5 rounded-full">-{pct}%</span>}
          {product.lowStock && inStock && <span className="text-[11px] font-bold bg-amber-400 text-white px-2 py-0.5 rounded-full">Poco stock</span>}
          {!inStock && <span className="text-[11px] font-bold bg-gray-500 text-white px-2 py-0.5 rounded-full">Agotado</span>}
        </div>
        {/* Celular: botón redondo siempre visible */}
        {inStock && (
          <button onClick={add} aria-label={`Agregar ${product.name} al carrito`}
            className="[@media(hover:hover)]:hidden absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-white/95 text-[#D2006E] shadow-md flex items-center justify-center active:scale-95 transition-transform">
            <Plus size={18}/>
          </button>
        )}
        {/* Escritorio: botón al pasar el mouse */}
        <div className="[@media(hover:none)]:hidden absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <button disabled={!inStock} onClick={add}
            className={`w-full py-2.5 text-xs font-bold tracking-wider uppercase rounded-xl transition-colors flex items-center justify-center gap-2
              ${inStock ? 'bg-[#D2006E] text-white hover:bg-[#E5108A]' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}>
            <ShoppingCart size={13}/> {inStock ? 'Agregar' : 'Agotado'}
          </button>
        </div>
      </div>
      <a href={href} className="px-0.5 block">
        {product.brand && <p className="text-[11px] font-bold text-[#D2006E] tracking-widest uppercase mb-0.5">{product.brand}</p>}
        <h3 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2 mb-2 group-hover:text-[#D2006E] transition-colors">{product.name}</h3>
        <p className="flex items-center gap-2">
          <span className={`text-base font-bold ${hasOffer ? 'text-[#D2006E]' : 'text-gray-900'}`}>{money(price)}</span>
          {hasOffer && <span className="text-sm text-gray-400 line-through">{money(product.price)}</span>}
          <span className="text-xs text-gray-400">USD</span>
        </p>
      </a>
    </article>
  );
}
