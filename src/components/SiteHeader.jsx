import React, { useEffect, useState } from 'react';
import { ShoppingCart, Menu, X, Instagram, Facebook, Heart } from 'lucide-react';
import { useCart, openCart, useHydrated } from '../lib/cart';
import { useFavs } from '../lib/favorites';

const NAV_LINKS = [
  { label: 'Inicio',    href: '/' },
  { label: 'Productos', href: '/products/' },
  { label: 'Nosotros',  href: '/#nosotros' },
];

// Encabezado común del sitio.
// variant "overlay": transparente sobre el hero y blanco al hacer scroll (portada).
// variant "solid":   siempre blanco (resto de páginas).
export default function SiteHeader({ variant = 'solid', current = '/', instagramUrl = '#', facebookUrl = '#' }) {
  const { cartCount: liveCount } = useCart();
  const favCount = useFavs().length;
  const hydrated  = useHydrated();
  const cartCount = hydrated ? liveCount : 0; // el HTML generado siempre muestra 0
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (variant !== 'overlay') return;
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  // Menú móvil: bloquear scroll y cerrar con Escape
  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = 'hidden';
    const onKey = e => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const light = variant === 'overlay' && !scrolled; // texto blanco sobre la foto
  const isCurrent = href => href === current;

  return (
    <>
      <header className={`${variant === 'overlay' ? 'fixed' : 'sticky'} top-0 left-0 right-0 z-50 transition-colors duration-300
        ${light ? 'bg-transparent' : 'bg-white/95 backdrop-blur-md border-b border-pink-100 shadow-sm'}`}
        style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="max-w-7xl mx-auto px-5 md:px-10 h-14 flex items-center justify-between">
          <a href="/" aria-label="GLAM Cosmetic, ir al inicio" className="flex items-center h-10">
            <img src={light ? '/glamblancoadmin.svg' : '/glam-negro.svg'} alt="GLAM Cosmetic" width="96" height="28" className="h-7 w-auto"/>
          </a>

          <nav aria-label="Principal" className={`hidden md:flex gap-8 text-xs font-semibold tracking-[0.2em] uppercase ${light ? 'text-white/85' : 'text-gray-700'}`}>
            {NAV_LINKS.map(l => (
              <a key={l.href} href={l.href} aria-current={isCurrent(l.href) ? 'page' : undefined}
                className={`py-2 hover:text-[#D2006E] transition-colors ${isCurrent(l.href) ? 'text-[#D2006E]' : ''}`}>{l.label}</a>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <a href="/products/?favoritos=1" aria-label={`Mis favoritos (${favCount})`} title="Mis favoritos"
              className={`relative w-11 h-11 flex items-center justify-center rounded-full transition-colors hover:text-[#D2006E] ${light ? 'text-white' : 'text-gray-700'}`}>
              <Heart size={19} strokeWidth={1.6}/>
              {favCount > 0 && <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 bg-[#D2006E] text-white text-[11px] font-bold rounded-full flex items-center justify-center">{favCount}</span>}
            </a>
            <button onClick={openCart} aria-label={`Abrir carrito (${cartCount} productos)`}
              className={`relative w-11 h-11 flex items-center justify-center rounded-full transition-colors hover:text-[#D2006E] ${light ? 'text-white' : 'text-gray-700'}`}>
              <ShoppingCart size={20} strokeWidth={1.5} />
              {cartCount > 0 && <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 bg-[#D2006E] text-white text-[11px] font-bold rounded-full flex items-center justify-center">{cartCount}</span>}
            </button>
            <button onClick={() => setMenuOpen(true)} aria-label="Abrir menú" aria-expanded={menuOpen}
              className={`md:hidden w-11 h-11 flex items-center justify-center rounded-full ${light ? 'text-white' : 'text-gray-700'}`}>
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] flex" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="glam-fade fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="glam-slide-in relative ml-auto w-[min(18rem,85vw)] bg-[#0C0210] h-[100dvh] overflow-y-auto flex flex-col px-8 py-10">
            <button onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" className="self-end w-11 h-11 -mr-3 -mt-3 flex items-center justify-center text-white/50 hover:text-white mb-6"><X size={22}/></button>
            <div className="mb-8">
              <img src="/glamblancoadmin.svg" alt="GLAM" className="h-9 w-auto mb-1"/>
              <p className="glam-title italic text-[#D2006E] text-lg">Cosmetic</p>
            </div>
            <nav aria-label="Menú móvil" className="flex flex-col gap-2">
              {NAV_LINKS.map(l => (
                <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)} aria-current={isCurrent(l.href) ? 'page' : undefined}
                  className={`py-3 text-base font-semibold tracking-[0.12em] uppercase transition-colors ${isCurrent(l.href) ? 'text-[#D2006E]' : 'text-white/75 hover:text-[#D2006E]'}`}>
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-auto flex gap-2">
              <a href={instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="w-11 h-11 flex items-center justify-center text-white/40 hover:text-[#D2006E] transition-colors"><Instagram size={20}/></a>
              <a href={facebookUrl}  target="_blank" rel="noreferrer" aria-label="Facebook"  className="w-11 h-11 flex items-center justify-center text-white/40 hover:text-[#D2006E] transition-colors"><Facebook size={20}/></a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
