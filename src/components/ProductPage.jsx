import React, { useEffect, useState } from 'react';
import {
  ChevronRight, Minus, Plus, ShoppingCart, MessageCircle, Share2, Check,
  BadgeCheck, Truck, Store, PackageX,
} from 'lucide-react';
import SiteHeader from './SiteHeader';
import ProductCard from './ProductCard';
import { addToCart, unitPrice } from '../lib/cart';
import { subscribeProduct, subscribeProducts } from '../lib/firebase';
import { WHATSAPP_NUMBER } from '../lib/data';
import { idFromSlug, productUrl } from '../lib/slug';

const money = n => `$${Number(n || 0).toFixed(2)}`;

const PERKS = [
  { icon: BadgeCheck, text: 'Producto original' },
  { icon: Truck,      text: 'Envío a domicilio' },
  { icon: Store,      text: 'Retiro en tienda' },
];

// Página de un producto.
// initialProduct llega listo al generar el sitio; en el navegador se actualiza en vivo
// (precio, stock). Si no llega (producto nuevo aún no publicado), se busca por la dirección.
export default function ProductPage({ initialProduct = null, related = [], siteUrl = 'https://glamcosmetic.netlify.app' }) {
  const [product, setProduct] = useState(initialProduct);
  const [status,  setStatus]  = useState(initialProduct ? 'ok' : 'loading'); // ok | loading | missing
  const [active,  setActive]  = useState(0);
  const [qty,     setQty]     = useState(1);
  const [added,   setAdded]   = useState(false);
  const [copied,  setCopied]  = useState(false);

  useEffect(() => {
    // Página ya generada: se escucha ese producto para tener precio y stock al día
    if (initialProduct) {
      return subscribeProduct(initialProduct.id,
        p => { if (p && p.visible !== false) setProduct(p); },
        () => {});
    }
    // Página de respaldo (producto nuevo): se busca por el id de la dirección, sin distinguir mayúsculas
    const wanted = idFromSlug(window.location.pathname.split('/').filter(Boolean).pop());
    return subscribeProducts(
      list => {
        const p = list.find(x => x.id.toLowerCase() === wanted && x.visible !== false);
        if (p) { setProduct(p); setStatus('ok'); document.title = `${p.name} | GLAM Cosmetic`; }
        else setStatus('missing');
      },
      () => setStatus('missing'));
  }, [initialProduct]);

  if (status === 'loading') {
    return (
      <div className="min-h-[100svh] bg-white">
        <SiteHeader variant="solid" current="/products/"/>
        <div className="flex justify-center py-40" aria-busy="true">
          <svg className="animate-spin w-8 h-8 text-[#D2006E]" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
        </div>
      </div>
    );
  }

  if (status === 'missing' || !product) {
    return (
      <div className="min-h-[100svh] bg-white">
        <SiteHeader variant="solid" current="/products/"/>
        <main id="contenido" className="gutter py-28 text-center max-w-md mx-auto">
          <PackageX size={40} className="mx-auto text-pink-200 mb-4"/>
          <h1 className="glam-title text-3xl font-bold text-gray-900 mb-2">Producto no disponible</h1>
          <p className="text-gray-500 mb-8">Puede que ya no esté a la venta o que el enlace esté incompleto.</p>
          <a href="/products/" className="inline-flex items-center gap-2 bg-[#D2006E] text-white text-sm font-semibold px-8 py-3.5 rounded-xl hover:bg-[#E5108A]">Ver todos los productos</a>
        </main>
      </div>
    );
  }

  const images   = [...new Set([product.image, ...(product.images || [])].filter(Boolean))];
  const price    = unitPrice(product);
  const hasOffer = price < Number(product.price);
  const pct      = hasOffer ? Math.round((1 - price / Number(product.price)) * 100) : 0;
  const inStock  = product.stock !== false;
  const url      = siteUrl.replace(/\/$/, '') + productUrl(product); // igual en el HTML y en el navegador
  const waText   = `Hola GLAM 💄 Quiero consultar por: ${product.brand ? product.brand + ' – ' : ''}${product.name} (${money(price)} USD)\n${url}`;

  const handleAdd = () => {
    if (!inStock) return;
    addToCart(product, qty);
    setAdded(true); setTimeout(() => setAdded(false), 1800);
  };
  const share = async () => {
    const data = { title: product.name, text: `${product.name} en GLAM Cosmetic`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* la clienta canceló */ }
  };

  return (
    <div className="min-h-[100svh] bg-white text-gray-900 overflow-x-clip">
      <SiteHeader variant="solid" current="/products/"/>

      <main id="contenido" className="max-w-7xl mx-auto gutter pt-5 md:pt-8 pb-28 md:pb-16">
        {/* Migas de pan */}
        <nav aria-label="Ruta" className="mb-5 md:mb-8">
          <ol className="flex items-center gap-1.5 text-xs text-gray-500 flex-wrap">
            <li><a href="/" className="hover:text-[#D2006E]">Inicio</a></li>
            <li aria-hidden="true"><ChevronRight size={12}/></li>
            <li><a href="/products/" className="hover:text-[#D2006E]">Productos</a></li>
            {product.category && <>
              <li aria-hidden="true"><ChevronRight size={12}/></li>
              <li><a href={`/products/?categoria=${encodeURIComponent(product.category)}`} className="hover:text-[#D2006E] capitalize">{product.category}</a></li>
            </>}
          </ol>
        </nav>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-14 items-start">
          {/* Galería */}
          <div className="md:sticky md:top-20 glam-reveal">
            <div className="relative aspect-square rounded-card overflow-hidden bg-[#FDF4F8] ring-1 ring-pink-100/70 max-h-[min(40rem,78svh)] mx-auto">
              {images[active]
                ? <img src={images[active]} alt={`${product.brand ? product.brand + ' – ' : ''}${product.name}`} className="w-full h-full object-cover" fetchpriority="high"/>
                : <span className="absolute inset-0 flex items-center justify-center text-pink-200"><ShoppingCart size={48} strokeWidth={1}/></span>}
              {hasOffer && <span className="absolute top-4 left-4 text-xs font-bold bg-[#D2006E] text-white px-3 py-1 rounded-full">-{pct}%</span>}
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
                {images.map((src, i) => (
                  <button key={src} onClick={() => setActive(i)} aria-label={`Ver foto ${i + 1}`} aria-current={i === active}
                    className={`shrink-0 w-16 h-16 md:w-20 md:h-20 rounded-xl overflow-hidden border-2 transition-colors ${i === active ? 'border-[#D2006E]' : 'border-transparent hover:border-pink-200'}`}>
                    <img src={src} alt="" className="w-full h-full object-cover" loading="lazy"/>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Información */}
          <div className="glam-reveal glam-reveal-d1">
            {product.brand && <p className="text-xs font-bold text-[#D2006E] tracking-[0.2em] uppercase mb-2">{product.brand}</p>}
            <h1 className="glam-title text-[clamp(1.75rem,2vw+1rem,2.6rem)] font-bold leading-tight mb-4">{product.name}</h1>

            <div className="flex items-baseline gap-3 flex-wrap mb-2">
              <span className={`text-3xl font-bold ${hasOffer ? 'text-[#D2006E]' : 'text-gray-900'}`}>{money(price)}</span>
              <span className="text-sm text-gray-400">USD</span>
              {hasOffer && <>
                <span className="text-lg text-gray-400 line-through">{money(product.price)}</span>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">Ahorras {money(Number(product.price) - price)}</span>
              </>}
            </div>

            <p className={`text-sm font-medium mb-6 flex items-center gap-2 ${inStock ? 'text-emerald-600' : 'text-red-500'}`}>
              <span className={`w-2 h-2 rounded-full ${inStock ? 'bg-emerald-500' : 'bg-red-400'}`}/>
              {inStock ? (product.lowStock ? 'Últimas unidades' : 'En stock') : 'Agotado por ahora'}
            </p>

            {product.hasTon && product.tonValue && (
              <p className="mb-6 text-sm"><span className="text-gray-500">Tono:</span> <strong className="text-gray-900">{product.tonValue}</strong></p>
            )}

            {product.description && <p className="text-gray-600 leading-relaxed mb-8 whitespace-pre-line">{product.description}</p>}

            {/* Cantidad + agregar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-3">
              <div className="flex items-center justify-between sm:justify-start border border-gray-200 rounded-xl h-14 sm:w-36 px-1">
                <button onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Restar uno" className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-[#D2006E] disabled:opacity-30"><Minus size={16}/></button>
                <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
                <button onClick={() => setQty(q => q + 1)} aria-label="Sumar uno" className="w-11 h-11 flex items-center justify-center text-gray-500 hover:text-[#D2006E]"><Plus size={16}/></button>
              </div>
              <button onClick={handleAdd} disabled={!inStock}
                className={`flex-1 h-14 rounded-xl text-[15px] font-semibold flex items-center justify-center gap-2 transition-all
                  ${!inStock ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : added ? 'bg-emerald-500 text-white' : 'bg-[#D2006E] text-white hover:bg-[#E5108A] shadow-lg shadow-[#D2006E]/25'}`}>
                {added ? <><Check size={18}/> Agregado al carrito</> : <><ShoppingCart size={18}/> {inStock ? 'Agregar al carrito' : 'Agotado'}</>}
              </button>
            </div>
            <div className="flex gap-3 mb-8">
              <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer"
                className="flex-1 h-12 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 flex items-center justify-center gap-2 hover:border-[#25D366] hover:text-[#1a9c4b] transition-colors">
                <MessageCircle size={17}/> Consultar por WhatsApp
              </a>
              <button onClick={share} aria-label="Compartir producto"
                className="h-12 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 flex items-center justify-center gap-2 hover:border-[#D2006E] hover:text-[#D2006E] transition-colors">
                {copied ? <><Check size={16}/> Copiado</> : <><Share2 size={16}/> <span className="hidden sm:inline">Compartir</span></>}
              </button>
            </div>

            <ul className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-6">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex flex-col items-center text-center gap-2 text-xs text-gray-600">
                  <span className="w-10 h-10 rounded-full bg-[#FDF4F8] text-[#D2006E] flex items-center justify-center"><Icon size={18} strokeWidth={1.6}/></span>{text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Relacionados */}
        {related.length > 0 && (
          <section aria-labelledby="relacionados" className="mt-[clamp(3.5rem,10svh,6rem)]">
            <div className="flex items-end justify-between mb-6 glam-reveal">
              <div>
                <p className="glam-eyebrow left mb-3">También te puede gustar</p>
                <h2 id="relacionados" className="glam-title fs-h2 font-bold">Más de <em className="italic font-normal text-[#D2006E] capitalize">{product.category || 'GLAM'}</em></h2>
              </div>
              <a href="/products/" className="hidden sm:inline text-xs font-bold tracking-[0.2em] uppercase text-[#D2006E] border-b border-[#D2006E]/30 pb-1">Ver todo</a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-6">
              {related.map((p, i) => <ProductCard key={p.id} product={p} index={i}/>)}
            </div>
          </section>
        )}
      </main>

      {/* Barra inferior en celular */}
      {inStock && (
        <div className="md:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-100" style={{ paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
          <div className="gutter pt-3 flex items-center gap-3">
            <div className="min-w-0">
              <p className="text-xs text-gray-500 truncate">{product.name}</p>
              <p className="text-lg font-bold">{money(price)}</p>
            </div>
            <button onClick={handleAdd} className={`ml-auto h-12 px-5 rounded-xl text-sm font-semibold text-white flex items-center gap-2 ${added ? 'bg-emerald-500' : 'bg-[#D2006E]'}`}>
              {added ? <><Check size={16}/> Agregado</> : <><ShoppingCart size={16}/> Agregar</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
