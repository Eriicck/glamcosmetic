import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingCart, Search, SlidersHorizontal, X,
  Plus, Minus, ChevronLeft, ChevronRight, Star, WifiOff, RefreshCw, MessageCircle
} from 'lucide-react';
import SiteHeader from './SiteHeader';
import { subscribeProducts } from '../lib/firebase';
import { WHATSAPP_NUMBER } from '../lib/data';
import { addToCart, unitPrice } from '../lib/cart';

const lower = v => String(v || '').trim().toLowerCase();
const createdSecs = p => p.createdAt?.seconds ?? p.createdAt?._seconds ?? 0;

const LOAD_TIMEOUT_MS = 12000; // si Firebase no responde en 12 s, mostramos aviso

const ITEMS_PER_PAGE = 16;
const SORT_OPTIONS   = ['Destacados', 'Precio: menor a mayor', 'Precio: mayor a menor', 'Más nuevos'];

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-pink-100">
      <button onClick={() => setOpen(o=>!o)} className="flex w-full items-center justify-between py-4 text-left">
        <span className="text-sm font-semibold text-gray-800">{title}</span>
        {open ? <Minus size={14} className="text-gray-400"/> : <Plus size={14} className="text-gray-400"/>}
      </button>
      <div className={`grid transition-all duration-300 ${open?'grid-rows-[1fr] opacity-100':'grid-rows-[0fr] opacity-0'}`}>
        <div className="overflow-hidden"><div className="pb-4">{children}</div></div>
      </div>
    </div>
  );
}

// ── Modal de producto ──────────────────────────────────────
// ✅ Centrado en mobile (no bottom-sheet)
// ✅ Máximo 90dvh
// ✅ Bloquea scroll del fondo mientras está abierto
function ProductModal({ product, onClose, onAddToCart }) {
  const [qty, setQty]           = useState(1);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    if (product) { setQty(1); setActiveImg(0); }
  }, [product]);

  // Bloquear scroll del fondo cuando el modal está abierto
  useEffect(() => {
    if (product) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [product]);

  if (!product) return null;

  const images   = (product.images?.length > 0) ? product.images : [product.image].filter(Boolean);
  const hasOffer = product.inOffer && product.offerPrice && Number(product.offerPrice) < Number(product.price);
  const pct      = hasOffer ? Math.round((1 - Number(product.offerPrice) / Number(product.price)) * 100) : 0;

  return (
    // ✅ items-center en todas las pantallas → modal centrado verticalmente
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6" role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="glam-fade fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}/>

      {/* ✅ max-h-[90dvh] y rounded-2xl en todas las pantallas */}
      <div className="glam-pop relative w-full md:max-w-3xl bg-white rounded-2xl overflow-hidden shadow-2xl"
        style={{ maxHeight: '90dvh', overflowY: 'auto' }}>

        {/* Botón cerrar */}
        <button onClick={onClose} aria-label="Cerrar"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-gray-100 transition-colors shadow-sm">
          <X size={17} className="text-gray-600"/>
        </button>

        <div className="grid md:grid-cols-2">
          {/* Imagen */}
          <div className="relative bg-[#FDF4F8]" style={{aspectRatio:'1'}}>
            <img src={images[activeImg]} alt={`${product.brand ? product.brand + ' – ' : ''}${product.name}`} className="w-full h-full object-cover object-center"/>
            {images.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                {images.map((_,i) => (
                  <button key={i} aria-label={`Ver foto ${i+1}`} onClick={() => setActiveImg(i)}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{width:i===activeImg?'24px':'6px',background:i===activeImg?'#D2006E':'rgba(210,0,110,0.25)'}}/>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 md:p-8 flex flex-col justify-between">
            <div>
              <span className="text-[12px] md:text-[10px] font-bold text-[#D2006E] tracking-widest uppercase">{product.brand}</span>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900 mt-2 leading-snug"
                style={{fontFamily:"'Playfair Display',serif"}}>{product.name}</h2>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex">
                  {[...Array(5)].map((_,i) => (
                    <Star key={i} size={11} className={i<Math.floor(product.rating||4)?'fill-[#D2006E] text-[#D2006E]':'fill-gray-200 text-gray-200'}/>
                  ))}
                </div>
                <span className="text-xs text-gray-400">({product.reviews||0})</span>
              </div>
              <div className="flex items-baseline gap-3 mt-4 flex-wrap">
                {hasOffer ? (
                  <>
                    <p className="text-2xl font-bold text-[#D2006E]">${Number(product.offerPrice).toFixed(2)} <span className="text-sm font-normal text-gray-400">USD</span></p>
                    <p className="text-base text-gray-400 line-through">${Number(product.price).toFixed(2)}</p>
                    <span className="text-[12px] md:text-[10px] font-bold bg-[#D2006E] text-white px-2 py-0.5 rounded-full uppercase">-{pct}%</span>
                  </>
                ) : (
                  <p className="text-2xl font-bold text-gray-900">${Number(product.price).toFixed(2)} <span className="text-sm font-normal text-gray-400">USD</span></p>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-4 leading-relaxed">
                {product.description||'Producto de belleza premium. Calidad garantizada para que luzcas increíble.'}
              </p>
              {product.hasTon && product.tonValue && (
                <div className="mt-3 inline-flex items-center gap-2 bg-pink-50 text-[#D2006E] text-xs font-semibold px-3 py-1 rounded-full">
                  💄 Tono: {product.tonValue}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-pink-200 rounded-lg h-10 overflow-hidden">
                  <button onClick={() => setQty(q=>Math.max(1,q-1))} className="px-3 text-gray-500 hover:bg-pink-50 h-full transition-colors flex items-center"><Minus size={14}/></button>
                  <span className="w-8 text-center text-sm font-bold">{qty}</span>
                  <button onClick={() => setQty(q=>q+1)} className="px-3 text-gray-500 hover:bg-pink-50 h-full transition-colors flex items-center"><Plus size={14}/></button>
                </div>
                {product.stock !== false
                  ? <span className="text-xs text-green-600 font-semibold">● En stock</span>
                  : <span className="text-xs text-red-400 font-semibold">● Sin stock</span>}
              </div>
              <button disabled={product.stock===false}
                onClick={() => { if(product.stock!==false){onAddToCart(product,qty);onClose();} }}
                className={`w-full text-white py-3.5 text-sm font-bold tracking-widest rounded-xl transition-all duration-300 shadow-md flex items-center justify-center gap-2
                  ${product.stock!==false?'bg-[#D2006E] hover:bg-[#E5108A]':'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                <ShoppingCart size={16} strokeWidth={1.5}/>
                {product.stock!==false?'Agregar al carrito':'Sin stock'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, index = 0, onAddToCart, onOpenModal }) {
  const hasOffer = product.inOffer && product.offerPrice && Number(product.offerPrice) < Number(product.price);
  const pct = hasOffer ? Math.round((1-Number(product.offerPrice)/Number(product.price))*100) : 0;
  return (
    <div className={`glam-reveal glam-reveal-d${(index % 4) + 1} group flex flex-col cursor-pointer`} onClick={() => onOpenModal(product)}
      role="button" tabIndex={0} aria-label={`Ver ${product.name}`} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenModal(product); } }}>
      <div className="relative overflow-hidden rounded-card bg-[#FDF4F8] mb-3 ring-1 ring-pink-100/70 group-hover:shadow-xl group-hover:shadow-pink-200/40 transition-shadow duration-500" style={{aspectRatio:'4/5'}}>
        {product.image
          ? <img src={product.image} alt={product.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"/>
          : <div className="w-full h-full flex items-center justify-center text-gray-300"><ShoppingCart size={32} strokeWidth={1}/></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"/>
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {hasOffer  && <span className="text-[11px] md:text-[10px] font-bold bg-[#D2006E] text-white px-2 py-0.5 rounded-full uppercase tracking-wider">-{pct}%</span>}
          {product.lowStock && <span className="text-[11px] md:text-[10px] font-bold bg-amber-400 text-white px-2 py-0.5 rounded-full uppercase">Poco stock</span>}
          {product.stock===false && <span className="text-[11px] md:text-[10px] font-bold bg-gray-400 text-white px-2 py-0.5 rounded-full uppercase">Agotado</span>}
        </div>
        {/* Celular: botón redondo siempre visible */}
        {product.stock!==false && (
          <button onClick={e=>{e.stopPropagation();onAddToCart(product,1);}} aria-label={`Agregar ${product.name} al carrito`}
            className="[@media(hover:hover)]:hidden absolute bottom-2.5 right-2.5 w-10 h-10 rounded-full bg-white/95 text-[#D2006E] shadow-md flex items-center justify-center active:scale-95 transition-transform">
            <Plus size={18}/>
          </button>
        )}
        <div className="[@media(hover:none)]:hidden absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <button disabled={product.stock===false}
            onClick={e=>{e.stopPropagation();if(product.stock!==false)onAddToCart(product,1);}}
            className={`w-full py-2.5 text-xs font-bold tracking-widest uppercase rounded-xl transition-colors flex items-center justify-center gap-2
              ${product.stock!==false?'bg-[#D2006E] text-white hover:bg-[#E5108A]':'bg-gray-300 text-gray-500 cursor-not-allowed'}`}>
            <ShoppingCart size={13}/> Agregar
          </button>
        </div>
      </div>
      <div className="px-0.5">
        <p className="text-[12px] md:text-[10px] font-bold text-[#D2006E] tracking-widest uppercase mb-0.5">{product.brand}</p>
        <p className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2 mb-2">{product.name}</p>
        <div className="flex items-center gap-2">
          {hasOffer
            ? <><span className="text-base font-bold text-[#D2006E]">${Number(product.offerPrice).toFixed(2)}</span><span className="text-sm text-gray-400 line-through">${Number(product.price).toFixed(2)}</span></>
            : <span className="text-base font-bold text-gray-900">${Number(product.price).toFixed(2)}</span>}
          <span className="text-xs text-gray-400">USD</span>
        </div>
      </div>
    </div>
  );
}

export default function Products({ initialProducts = [] }) {
  const [products,        setProducts]        = useState(() => initialProducts.filter(p => p.visible !== false));
  const [loading,         setLoading]         = useState(initialProducts.length === 0);
  const [search,          setSearch]          = useState('');
  const [sortBy,          setSortBy]          = useState('Destacados');
  const [filterOpen,      setFilterOpen]      = useState(false);
  const [selectedCats,    setSelectedCats]    = useState([]);
  const [selectedBrands,  setSelectedBrands]  = useState([]);
  const [minPrice,        setMinPrice]        = useState('');
  const [maxPrice,        setMaxPrice]        = useState('');
  const [currentPage,     setCurrentPage]     = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loadError,       setLoadError]       = useState(false);
  const [retryKey,        setRetryKey]        = useState(0);

  // Filtro de categoría desde la URL: /products/?categoria=Labios
  useEffect(() => {
    const cat = new URLSearchParams(window.location.search).get('categoria');
    if (cat) setSelectedCats([cat]); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  // Cerrar modal / filtros con Escape
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setSelectedProduct(null); setFilterOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Productos en tiempo real desde Firebase.
  // Si falla o tarda demasiado → aviso con "Reintentar" (nunca una sección en blanco).
  useEffect(() => {
    let gotData = false;
    const timer = setTimeout(() => {
      if (!gotData) { setLoading(false); setLoadError(true); }
    }, LOAD_TIMEOUT_MS);
    const unsub = subscribeProducts(prods => {
      gotData = true; clearTimeout(timer);
      setProducts(prods.filter(p=>p.visible!==false));
      setLoading(false); setLoadError(false);
    }, () => {
      clearTimeout(timer);
      setLoading(false); setLoadError(true);
    });
    return () => { clearTimeout(timer); unsub(); };
  }, [retryKey]);

  const ALL_CATS   = useMemo(() => [...new Set(products.map(p=>p.category).filter(Boolean))], [products]);
  const ALL_BRANDS = useMemo(() => [...new Set(products.map(p=>p.brand).filter(Boolean))],    [products]);

  const filtered = useMemo(() => {
    let list = [...products];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p=>(p.name||'').toLowerCase().includes(q)||(p.brand||'').toLowerCase().includes(q));
    }
    if (selectedCats.length)   list = list.filter(p=>selectedCats.map(lower).includes(lower(p.category)));
    if (selectedBrands.length) list = list.filter(p=>selectedBrands.includes(p.brand));
    if (minPrice!=='') list = list.filter(p=>unitPrice(p)>=Number(minPrice));
    if (maxPrice!=='') list = list.filter(p=>unitPrice(p)<=Number(maxPrice));
    switch(sortBy){
      case 'Precio: menor a mayor': list.sort((a,b)=>unitPrice(a)-unitPrice(b)); break;
      case 'Precio: mayor a menor': list.sort((a,b)=>unitPrice(b)-unitPrice(a)); break;
      case 'Más nuevos':            list.sort((a,b)=>createdSecs(b)-createdSecs(a)); break;
      default: break; // Destacados: con stock primero
    }
    if (sortBy==='Destacados') list.sort((a,b)=>(a.stock===false)-(b.stock===false));
    return list;
  }, [products,search,sortBy,selectedCats,selectedBrands,minPrice,maxPrice]);

  const totalPages     = Math.ceil(filtered.length/ITEMS_PER_PAGE);
  const currentProducts = filtered.slice((currentPage-1)*ITEMS_PER_PAGE, currentPage*ITEMS_PER_PAGE);
  const hasFilters     = selectedCats.length>0||selectedBrands.length>0||minPrice!==''||maxPrice!=='';

  const handlePageChange = p => { setCurrentPage(p); window.scrollTo({top:0,behavior:'smooth'}); };
  const toggleCat   = c => { setSelectedCats(s=>s.map(lower).includes(lower(c))?s.filter(x=>lower(x)!==lower(c)):[...s,c]); setCurrentPage(1); };
  const toggleBrand = b => { setSelectedBrands(s=>s.includes(b)?s.filter(x=>x!==b):[...s,b]); setCurrentPage(1); };
  const clearFilters = () => { setSelectedCats([]); setSelectedBrands([]); setMinPrice(''); setMaxPrice(''); setCurrentPage(1); };
  const handleAddToCart = (product, qty = 1) => addToCart(product, qty);

  return (
    <div className="min-h-[100svh] bg-white text-gray-900 overflow-x-clip">

      <SiteHeader variant="solid" current="/products/" />

      {/* Banda de título */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#FDF4F8] to-white">
        <div className="absolute -top-24 right-[-6rem] w-80 h-80 rounded-full bg-[#D2006E]/10 blur-3xl pointer-events-none"/>
        <div className="relative max-w-7xl mx-auto gutter pt-[clamp(2rem,6svh,3.5rem)] pb-[clamp(1.5rem,4svh,2.5rem)] text-center glam-reveal">
          <p className="glam-eyebrow mb-4">Catálogo</p>
          <h1 className="glam-title fs-h2 font-bold text-[#0D0D12]">
            {selectedCats.length===1 ? <>Productos de <em className="italic font-normal text-[#D2006E] capitalize">{selectedCats[0]}</em></> : <>Todos los <em className="italic font-normal text-[#D2006E]">productos</em></>}
          </h1>
          {ALL_CATS.length > 0 && (
            <div className="mt-6 flex gap-2 justify-start md:justify-center overflow-x-auto -mx-[var(--gutter)] px-[var(--gutter)] pb-1 [scrollbar-width:none]">
              <button onClick={()=>{setSelectedCats([]);setCurrentPage(1);}}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${selectedCats.length===0?'bg-[#0C0210] text-white border-[#0C0210]':'bg-white text-gray-700 border-pink-100 hover:border-[#D2006E]'}`}>Todo</button>
              {ALL_CATS.map(c=>{
                const on = selectedCats.map(lower).includes(lower(c));
                return <button key={c} onClick={()=>{setSelectedCats(on?[]:[c]);setCurrentPage(1);}} aria-pressed={on}
                  className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border capitalize transition-colors ${on?'bg-[#D2006E] text-white border-[#D2006E]':'bg-white text-gray-700 border-pink-100 hover:border-[#D2006E]'}`}>{c}</button>;
              })}
            </div>
          )}
        </div>
      </div>

      <main id="contenido" className="w-full max-w-7xl mx-auto gutter pb-8 md:pb-12">
        {/* Barra de herramientas fija al hacer scroll */}
        <div className="sticky top-14 z-30 -mx-[var(--gutter)] px-[var(--gutter)] py-3 mb-6 bg-white/90 backdrop-blur-md border-b border-pink-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-gray-500 flex-shrink-0" aria-live="polite"><strong className="text-gray-900">{filtered.length}</strong> {filtered.length===1?'producto':'productos'}</span>
            <div className="flex items-center gap-2 flex-1 sm:flex-none justify-end">
              <div className="relative flex-1 sm:flex-none">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                <input type="search" aria-label="Buscar productos" placeholder="Buscar…" value={search}
                  onChange={e=>{setSearch(e.target.value);setCurrentPage(1);}}
                  className="pl-9 pr-3 h-10 border border-pink-100 rounded-full text-sm focus:outline-none focus:border-[#D2006E] transition-colors w-full sm:w-56 bg-white"/>
              </div>
              <select aria-label="Ordenar productos" value={sortBy} onChange={e=>setSortBy(e.target.value)}
                className="hidden sm:block border border-pink-100 rounded-full h-10 px-3 text-sm text-gray-700 focus:outline-none cursor-pointer bg-white">
                {SORT_OPTIONS.map(o=><option key={o}>{o}</option>)}
              </select>
              <button onClick={()=>setFilterOpen(true)} aria-label="Filtrar y ordenar"
                className="relative flex items-center gap-1.5 text-sm font-semibold border border-pink-100 rounded-full h-10 px-3.5 hover:border-[#D2006E] hover:text-[#D2006E] transition-colors flex-shrink-0 bg-white">
                <SlidersHorizontal size={15}/> <span className="hidden sm:inline">Filtrar</span> {hasFilters && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-[#D2006E] rounded-full ring-2 ring-white"/>}
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-32">
            <svg className="animate-spin w-8 h-8 text-[#D2006E]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
          </div>
        ) : loadError && products.length===0 ? (
          <div role="alert" className="glam-reveal text-center py-16 md:py-20 px-4 max-w-md mx-auto">
            <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-pink-50 flex items-center justify-center">
              <WifiOff size={24} className="text-[#D2006E]"/>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2" style={{fontFamily:"'Playfair Display',serif"}}>No pudimos cargar los productos</h3>
            <p className="text-sm text-gray-500 leading-relaxed mb-6">Puede ser tu conexión o un problema momentáneo. Intenta de nuevo o escríbenos y te ayudamos con tu pedido.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={()=>{ setLoading(true); setLoadError(false); setRetryKey(k=>k+1); }}
                className="inline-flex items-center justify-center gap-2 bg-[#D2006E] text-white text-sm font-bold px-6 py-3 rounded-full hover:bg-[#E5108A] transition-colors">
                <RefreshCw size={15}/> Reintentar
              </button>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola GLAM, quiero ver los productos disponibles')}`} target="_blank" rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-pink-200 text-[#D2006E] text-sm font-bold px-6 py-3 rounded-full hover:border-[#D2006E] transition-colors">
                <MessageCircle size={15}/> Escribir por WhatsApp
              </a>
            </div>
          </div>
        ) : currentProducts.length===0 ? (
          <div className="text-center py-20 text-gray-400">
            <Search size={40} className="mx-auto mb-4 opacity-20"/>
            <p className="text-sm">{hasFilters||search ? 'No hay productos con esos filtros.' : 'Todavía no hay productos publicados.'}</p>
            {hasFilters && <button onClick={clearFilters} className="mt-3 text-xs text-[#D2006E] underline underline-offset-2">Limpiar filtros</button>}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 md:gap-x-6 md:gap-y-10">
            {currentProducts.map((p,i)=><ProductCard key={p.id} index={i} product={p} onAddToCart={handleAddToCart} onOpenModal={setSelectedProduct}/>)}
          </div>
        )}

        {totalPages>1 && (
          <div className="mt-[clamp(2.5rem,8svh,4.5rem)] flex items-center justify-center gap-2 text-sm">
            <button onClick={()=>handlePageChange(currentPage-1)} disabled={currentPage===1}
              className="w-9 h-9 rounded-full border border-pink-100 flex items-center justify-center hover:border-[#D2006E] disabled:opacity-30 transition-colors">
              <ChevronLeft size={15}/>
            </button>
            {Array.from({length:totalPages},(_,i)=>i+1)
              .filter(p=>p===1||p===totalPages||Math.abs(p-currentPage)<=1)
              .reduce((acc,p,idx,arr)=>{if(idx>0&&p-arr[idx-1]>1)acc.push('…');acc.push(p);return acc;},[])
              .map((p,i)=>p==='…'
                ?<span key={`e${i}`} className="text-gray-400 px-1">…</span>
                :<button key={p} onClick={()=>handlePageChange(p)}
                   className={`w-9 h-9 rounded-full text-sm font-semibold transition-all ${p===currentPage?'bg-[#D2006E] text-white':'border border-pink-100 text-gray-700 hover:border-[#D2006E]'}`}>
                   {p}
                 </button>
              )}
            <button onClick={()=>handlePageChange(currentPage+1)} disabled={currentPage===totalPages}
              className="w-9 h-9 rounded-full border border-pink-100 flex items-center justify-center hover:border-[#D2006E] disabled:opacity-30 transition-colors">
              <ChevronRight size={15}/>
            </button>
          </div>
        )}
      </main>

      {/* Filter Drawer */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Filtros">
          <div className="glam-fade fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={()=>setFilterOpen(false)}/>
          <div className="glam-slide-in relative ml-auto w-[min(18rem,85vw)] bg-white h-[100dvh] overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-pink-100">
              <span className="font-bold text-gray-900 text-sm">Filtrar</span>
              <button onClick={()=>setFilterOpen(false)} aria-label="Cerrar filtros" className="text-gray-400 hover:text-gray-900 transition-colors"><X size={18}/></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {ALL_CATS.length>0 && (
                <Accordion title="Categorías" defaultOpen>
                  <div className="space-y-3 pt-1">
                    {ALL_CATS.map(c=>(
                      <label key={c} className="flex items-center gap-3 cursor-pointer group">
                        <input type="checkbox" checked={selectedCats.map(lower).includes(lower(c))} onChange={()=>toggleCat(c)} className="w-4 h-4 rounded accent-[#D2006E]"/>
                        <span className="text-sm text-gray-600 group-hover:text-[#D2006E] transition-colors capitalize">{c}</span>
                      </label>
                    ))}
                  </div>
                </Accordion>
              )}
              <Accordion title="Ordenar por" defaultOpen>
                <div className="space-y-3 pt-1">
                  {SORT_OPTIONS.map(o=>(
                    <label key={o} className="flex items-center gap-3 cursor-pointer group">
                      <input type="radio" name="orden" checked={sortBy===o} onChange={()=>setSortBy(o)} className="w-4 h-4 accent-[#D2006E]"/>
                      <span className="text-sm text-gray-600 group-hover:text-[#D2006E] transition-colors">{o}</span>
                    </label>
                  ))}
                </div>
              </Accordion>
              <Accordion title="Precio">
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex items-center border border-pink-100 rounded-lg p-2 flex-1">
                    <span className="text-xs text-gray-400 mr-1">$</span>
                    <input type="number" placeholder="0" value={minPrice} onChange={e=>{setMinPrice(e.target.value);setCurrentPage(1);}} className="w-full outline-none text-sm bg-transparent"/>
                  </div>
                  <span className="text-gray-400 text-sm">—</span>
                  <div className="flex items-center border border-pink-100 rounded-lg p-2 flex-1">
                    <span className="text-xs text-gray-400 mr-1">$</span>
                    <input type="number" placeholder="999" value={maxPrice} onChange={e=>{setMaxPrice(e.target.value);setCurrentPage(1);}} className="w-full outline-none text-sm bg-transparent"/>
                  </div>
                </div>
              </Accordion>
              {ALL_BRANDS.length>0 && (
                <Accordion title="Marcas" defaultOpen>
                  <div className="space-y-3 pt-1 max-h-48 overflow-y-auto pr-1">
                    {ALL_BRANDS.map(b=>(
                      <label key={b} className="flex items-center gap-3 cursor-pointer group">
                        <input type="checkbox" checked={selectedBrands.includes(b)} onChange={()=>toggleBrand(b)} className="w-4 h-4 rounded accent-[#D2006E]"/>
                        <span className="text-sm text-gray-600 group-hover:text-[#D2006E] transition-colors">{b}</span>
                      </label>
                    ))}
                  </div>
                </Accordion>
              )}
            </div>
            <div className="border-t border-pink-100 p-4 space-y-2">
              <button onClick={()=>setFilterOpen(false)} className="w-full bg-[#D2006E] text-white py-3 text-sm font-bold tracking-widest hover:bg-[#E5108A] transition-colors rounded-xl">APLICAR</button>
              <button onClick={()=>{clearFilters();setFilterOpen(false);}} className="w-full text-sm text-gray-500 py-2 hover:text-[#D2006E] transition-colors">Eliminar todo</button>
            </div>
          </div>
        </div>
      )}

      <ProductModal product={selectedProduct} onClose={()=>setSelectedProduct(null)} onAddToCart={handleAddToCart}/>
    </div>
  );
}