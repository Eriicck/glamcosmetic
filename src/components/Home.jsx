import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChevronRight, Instagram, Facebook, ArrowRight, Sparkles, MapPin, BadgeCheck, Truck, Store, MessageCircle } from 'lucide-react';
import SiteHeader from './SiteHeader';
import ReelsSection from './Reels';
import { DEFAULT_CONFIG, LS_KEY, prepareConfig } from '../lib/siteConfig';
import { getConfigLite } from '../lib/configLite';
import { altFor, IMG } from '../lib/images';
import { WHATSAPP_NUMBER, WHATSAPP_DISPLAY } from '../lib/data';

const BRANDS = [
  'ABIB','ANUA','COSRX','BEAUTY OF JOSEON','INNISFREE','CLIO',
  'ROMAND','ETUDE HOUSE','PERIPERA','MISSHA','SOME BY MI',
  'ISNTREE','ROUND LAB','MEDIHEAL','KLAIRS','APLB'
];

// Beneficios (los mismos que ya ofrece la tienda: envío, retiro y WhatsApp)
const BENEFITS = [
  { icon: BadgeCheck,    title: 'Productos originales',  text: 'Marcas coreanas auténticas' },
  { icon: Truck,         title: 'Envío a domicilio',     text: 'Coordinamos tu entrega' },
  { icon: Store,         title: 'Retiro en tienda',      text: 'Pasa a buscar tu pedido' },
  { icon: MessageCircle, title: 'Atención por WhatsApp', text: 'Te asesoramos al instante' },
];

// initialConfig: configuración leída de Firebase al generar el sitio (HTML listo para Google).
// En el navegador se actualiza con lo último guardado en el Admin.
export default function Home({ initialConfig }) {
  const heroVideoRef = useRef(null);
  const ctaBgRef     = useRef(null);

  const [heroSlide,      setHeroSlide]       = useState(0);
  const [heroTransition, setHeroTransition]  = useState(true);
  const [rawConfig,      setRawConfig]       = useState(initialConfig || DEFAULT_CONFIG);

  const cfg = useMemo(() => prepareConfig({ ...DEFAULT_CONFIG, ...rawConfig }), [rawConfig]);
  const { hero, cta, categories, editorial, general } = cfg;
  const editorialTitle   = cfg.editorialTitle   || 'Vive el glam';
  const editorialEyebrow = cfg.editorialEyebrow || 'Editorial';
  const visibleCats      = (categories || []).filter(c => c.visible);
  const heroSlides       = hero?.slides || [];
  const isVideoMode      = hero?.mode === 'video' && hero?.videoSrc;

  // ── Cargar config de Firebase (sync entre dispositivos) ───
  useEffect(() => {
    let alive = true;
    getConfigLite().then(fbConfig => {
      if (!fbConfig || !alive) return;
      try {
        const local = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
        localStorage.setItem(LS_KEY, JSON.stringify({ ...local, ...fbConfig }));
      } catch { /* sin storage */ }
      setRawConfig(fbConfig);
    }).catch(() => {}); // sin conexión → queda la versión generada
    return () => { alive = false; };
  }, []);

  // ── Scroll + parallax ─────────────────────────────────────
  // (se mueve el fondo directamente, sin re-renderizar toda la página en cada scroll)
  useEffect(() => {
    if (!cta?.src) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ctaBgRef.current; if (!el) return;
        const rect = el.parentElement.getBoundingClientRect();
        el.style.transform = `translate3d(0, ${rect.top * -0.2}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); };
  }, [cta?.src]);

  // ── Autoplay video hero (iOS fix) ─────────────────────────
  useEffect(() => {
    if (!isVideoMode) return;
    const v = heroVideoRef.current; if (!v) return;
    v.muted = true; v.defaultMuted = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    const tryPlay = () => v.play().catch(() => {});
    tryPlay();
    document.addEventListener('touchstart', tryPlay, { once: true });
    return () => document.removeEventListener('touchstart', tryPlay);
  }, [isVideoMode, hero?.videoSrc]);

  // ── Slideshow autoplay ────────────────────────────────────
  useEffect(() => {
    if (isVideoMode || heroSlides.length <= 1) return;
    const t = setInterval(() => {
      setHeroTransition(false);
      setTimeout(() => { setHeroSlide(s => (s + 1) % heroSlides.length); setHeroTransition(true); }, 50);
    }, hero?.slideInterval || 5000);
    return () => clearInterval(t);
  }, [isVideoMode, heroSlides.length, hero?.slideInterval]);

  // Animaciones de entrada: las maneja lib/reveal.js (Layout) en todo el sitio.
  const overlayAlpha = (hero?.overlayOpacity || 50) / 100;

  // Título "Nosotros": la parte después de la coma va en cursiva (sin repetirla)
  const aboutTitle = general?.aboutTitle || 'Belleza que empodera, glamour que inspira.';
  const commaAt    = aboutTitle.indexOf(',');
  const aboutLine1 = commaAt > -1 ? aboutTitle.slice(0, commaAt + 1) : aboutTitle;
  const aboutLine2 = commaAt > -1 ? aboutTitle.slice(commaAt + 1).trim() : '';

  const year = new Date().getFullYear();

  return (
    <div className="min-h-[100svh] bg-white text-gray-900 overflow-x-clip">
      <style>{`
        @keyframes marquee  { from{transform:translateX(0)} to{transform:translateX(-50%)} }
        @keyframes scrollCue{ 0%{transform:translateY(-100%)} 100%{transform:translateY(100%)} }
        .editorial-card { flex:1; transition:flex .6s cubic-bezier(.4,0,.2,1); }
        @media(hover:hover){
          .editorial-wrap:hover .editorial-card{flex:.75;}
          .editorial-wrap:hover .editorial-card:hover{flex:1.6;}
        }
      `}</style>

      <SiteHeader variant="overlay" current="/" instagramUrl={general?.instagramUrl||'#'} facebookUrl={general?.facebookUrl||'#'} />

      <main id="contenido">
      {/* ══ HERO ══════════════════════════════════════════ */}
      <section className="relative h-[100svh] min-h-[30rem] flex items-center justify-center overflow-hidden bg-[#0C0210]">
        {isVideoMode && (
          <video ref={heroVideoRef} src={hero.videoSrc} muted loop playsInline autoPlay
            className="absolute inset-0 w-full h-full object-cover"/>
        )}
        {!isVideoMode && heroSlides.map((slide, i) => (
          <div key={slide.id||i} className="absolute inset-0"
            style={{ opacity: i===heroSlide && heroTransition ? 1 : 0, zIndex: i===heroSlide?1:0, transition:'opacity 1.4s cubic-bezier(.4,0,.2,1)' }}>
            <img src={slide.src} alt={i === heroSlide ? altFor(slide.src, 'Portada GLAM Cosmetic') : ''}
              aria-hidden={i !== heroSlide}
              className={`w-full h-full object-cover object-center transition-transform duration-[7000ms] ease-out ${i===heroSlide ? 'scale-105' : 'scale-100'}`}
              fetchpriority={i === 0 ? 'high' : 'low'} loading={i === 0 ? 'eager' : 'lazy'}/>
          </div>
        ))}
        {/* Velo: oscuro abajo + viñeta suave para que el texto siempre se lea */}
        <div className="absolute inset-0 z-10" style={{ background:`rgba(12,2,16,${overlayAlpha * .8})` }}/>
        <div className="absolute inset-0 z-10" style={{ background:'radial-gradient(ellipse 55% 45% at center, rgba(12,2,16,.38), transparent 75%), radial-gradient(ellipse at center, transparent 35%, rgba(12,2,16,.55) 100%)' }}/>
        <div className="absolute inset-x-0 bottom-0 h-[38%] z-10 bg-gradient-to-t from-[#0C0210] to-transparent"/>

        <div className="relative z-20 text-center gutter max-w-3xl mx-auto pt-12">
          <p className="glam-eyebrow on-dark mb-5 glam-hero-in">{hero?.tagline||'Belleza · Poder'}</p>
          <h1 className="flex justify-center mb-2 glam-hero-in glam-hero-d1">
            <img src="/glamblancoadmin.svg" alt={`${hero?.title||'GLAM'} ${hero?.titleSub||'Cosmetic'} – maquillaje y skincare`} width="320" height="96" className="fs-hero-logo drop-shadow-[0_8px_30px_rgba(0,0,0,.35)]"/>
          </h1>
          <p className="glam-title italic font-normal text-[#FF4DA6] glam-hero-in glam-hero-d2" style={{fontSize:'clamp(1.5rem, min(3vw, 5svh) + .6rem, 2.4rem)'}}>{hero?.titleSub||'Cosmetic'}</p>
          <p className="text-white/80 fs-lead mt-3 mb-[clamp(1.5rem,5svh,2.5rem)] font-light glam-hero-in glam-hero-d3">{hero?.subtitle||'Tu glamour, sin límites'}</p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 glam-hero-in glam-hero-d4 max-w-xs sm:max-w-none mx-auto">
            <a href="/products/"
              className="inline-flex items-center justify-center gap-2 bg-[#D2006E] text-white text-xs font-bold tracking-[0.18em] uppercase px-9 py-4 rounded-full hover:bg-[#E5108A] transition-all duration-300 shadow-lg shadow-[#D2006E]/35 hover:-translate-y-0.5">
              Explorar tienda <ArrowRight size={14}/>
            </a>
            <a href="#nosotros"
              className="inline-flex items-center justify-center border border-white/30 text-white/85 text-xs font-semibold tracking-[0.18em] uppercase px-8 py-4 rounded-full backdrop-blur-sm bg-white/5 hover:bg-white/10 hover:border-white/60 hover:text-white transition-all duration-300">
              Nosotros
            </a>
          </div>
        </div>

        {!isVideoMode && heroSlides.length > 1 && (
          <div className="absolute bottom-[max(2rem,4svh)] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1">
            {heroSlides.map((_,i) => (
              <button key={i} aria-label={`Ver imagen ${i+1}`} onClick={() => {setHeroSlide(i);setHeroTransition(true);}}
                className="p-2">
                <span className="block rounded-full bg-white transition-all duration-500"
                  style={{width:i===heroSlide?'28px':'6px',height:'6px',opacity:i===heroSlide?1:0.4}}/>
              </button>
            ))}
          </div>
        )}
        {/* Indicador de scroll */}
        <a href="#categorias" aria-label="Bajar a categorías" className="hidden md:flex absolute bottom-[max(2rem,4svh)] right-[var(--gutter)] z-20 flex-col items-center gap-2 text-white/60 hover:text-white transition-colors">
          <span className="text-[10px] tracking-[0.3em] uppercase [writing-mode:vertical-rl]">Desliza</span>
          <span className="relative w-px h-12 overflow-hidden bg-white/20">
            <span className="absolute inset-0 bg-white" style={{animation:'scrollCue 2.2s cubic-bezier(.6,0,.4,1) infinite'}}/>
          </span>
        </a>
      </section>

      {/* ══ BENEFICIOS ═════════════════════════════════════ */}
      <section aria-label="Beneficios" className="bg-white border-b border-pink-100">
        <ul className="max-w-7xl mx-auto gutter grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5 py-[clamp(1.25rem,3svh,2rem)]">
          {BENEFITS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className={`glam-reveal glam-reveal-d${i+1} flex items-center gap-3`}>
              <span className="flex-shrink-0 w-11 h-11 rounded-full bg-[#FDF4F8] text-[#D2006E] flex items-center justify-center"><Icon size={19} strokeWidth={1.6}/></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-gray-900 leading-tight">{title}</span>
                <span className="block text-xs text-gray-500 leading-snug mt-0.5">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ══ CATEGORÍAS ═════════════════════════════════════ */}
      {visibleCats.length > 0 && (
        <section id="categorias" className="relative section-y overflow-hidden scroll-mt-14">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-cover bg-center glam-bg-fixed" role="presentation"
              style={{ backgroundImage: `url(${IMG.fondoExplorar})`, backgroundAttachment: 'fixed' }}/>
            <div className="absolute inset-0 bg-[#0C0210]/85"/>
          </div>
          <div className="relative z-10 max-w-7xl mx-auto gutter">
            <div className="text-center mb-[clamp(2rem,5svh,3.5rem)] glam-reveal">
              <p className="glam-eyebrow on-dark mb-4">Explorar</p>
              <h2 className="glam-title fs-h2 font-bold text-white">
                Compra por <em className="italic font-normal text-[#FF4DA6]">categoría</em>
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
              {visibleCats.map((cat,i) => (
                <a key={cat.id} href={`/products/?categoria=${encodeURIComponent(cat.label)}`} aria-label={`Ver productos de ${cat.label}`}
                  className={`glam-reveal glam-reveal-d${Math.min(i+1,4)} group relative overflow-hidden rounded-card aspect-[4/5] max-h-[min(24rem,52svh)] w-full bg-gray-800 ring-1 ring-white/10 hover:ring-[#D2006E]/60 shadow-lg shadow-black/30 transition-all duration-500 hover:-translate-y-1`}>
                  {cat.img && <img src={cat.img} alt={`Categoría ${cat.label}`} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy"/>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"/>
                  <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 pl-4 pr-1.5 py-1.5">
                    <span className="text-white font-semibold text-sm truncate">{cat.label}</span>
                    <span className="w-7 h-7 rounded-full bg-[#D2006E] text-white flex items-center justify-center transition-transform group-hover:translate-x-0.5"><ChevronRight size={14}/></span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ EDITORIAL ═════════════════════════════════════ */}
      {editorial?.length > 0 && (
        <section className="section-y bg-[#FDF4F8]">
          <div className="max-w-7xl mx-auto gutter">
            <div className="flex items-end justify-between gap-6 mb-[clamp(1.75rem,4svh,2.75rem)] glam-reveal">
              <div>
                <p className="glam-eyebrow left mb-4">{editorialEyebrow}</p>
                <h2 className="glam-title fs-h2 font-bold text-[#0D0D12]">
                  {editorialTitle.split(' ').slice(0,-1).join(' ')}{' '}
                  <em className="italic font-normal text-[#D2006E]">{editorialTitle.split(' ').slice(-1)}</em>
                </h2>
              </div>
              <a href="/products/" className="hidden md:inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-[#D2006E] border-b border-[#D2006E]/30 pb-1 hover:gap-4 hover:border-[#D2006E] transition-all">
                Ver todo <ArrowRight size={14}/>
              </a>
            </div>

            {/* Desktop: se expande la tarjeta al pasar el mouse */}
            <div className="hidden md:flex editorial-wrap gap-3 h-[clamp(19rem,52svh,32rem)] glam-reveal">
              {editorial.map(item => (
                <a key={item.id} href={item.link||'/products/'} aria-label={`${item.tag}: ${item.label}`}
                  className="editorial-card group relative overflow-hidden rounded-card bg-gray-100 shadow-sm">
                  {item.img && <img src={item.img} alt={altFor(item.img, item.label)} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy"/>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"/>
                  <span className="absolute top-4 left-4 text-[11px] font-bold tracking-[0.15em] uppercase text-white bg-[#D2006E] px-3 py-1.5 rounded-full shadow">{item.tag}</span>
                  <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
                    <span className="glam-title text-white text-xl italic">{item.label}</span>
                    <span className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white flex items-center justify-center group-hover:bg-[#D2006E] group-hover:border-[#D2006E] transition-colors"><ArrowRight size={16}/></span>
                  </div>
                </a>
              ))}
            </div>

            {/* Celular: carrusel horizontal deslizable */}
            <div className="md:hidden -mx-[var(--gutter)] px-[var(--gutter)] flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none]">
              {editorial.map((item,i) => (
                <a key={item.id} href={item.link||'/products/'} aria-label={`${item.tag}: ${item.label}`}
                  className={`glam-reveal glam-reveal-d${Math.min(i+1,4)} snap-start shrink-0 w-[78%] relative overflow-hidden rounded-card bg-gray-100 aspect-[4/5] max-h-[62svh]`}>
                  {item.img && <img src={item.img} alt={altFor(item.img, item.label)} className="absolute inset-0 w-full h-full object-cover" loading="lazy"/>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"/>
                  <span className="absolute top-3 left-3 text-[11px] font-bold tracking-[0.15em] uppercase text-white bg-[#D2006E] px-3 py-1.5 rounded-full">{item.tag}</span>
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                    <span className="glam-title text-white text-lg italic">{item.label}</span>
                    <ChevronRight size={18} className="text-white/80"/>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ══ REELS ═════════════════════════════════════════ */}
      <ReelsSection reels={cfg.reels || []} eyebrow={cfg.reelsEyebrow || 'Descubrí'} title={cfg.reelsTitle || 'GLAM en acción'}/>

      {/* ══ MARCAS ════════════════════════════════════════ */}
      <section className="py-[clamp(2rem,5svh,3rem)] bg-white overflow-hidden glam-reveal">
        <div className="text-center mb-6">
          <p className="glam-eyebrow">Marcas que ofrecemos</p>
        </div>
        <p className="sr-only">{BRANDS.join(', ')}</p>
        <div className="glam-marquee relative flex overflow-hidden" aria-hidden="true">
          {/* Dos copias seguidas: al moverse -50% vuelve al inicio sin saltos */}
          <div className="flex items-center whitespace-nowrap flex-shrink-0" style={{animation:'marquee 45s linear infinite'}}>
            {[...BRANDS, ...BRANDS].map((b,i)=>(
              <span key={i} className="glam-title text-[clamp(1rem,1.2vw+.6rem,1.35rem)] font-bold tracking-wide text-gray-400 hover:text-[#D2006E] transition-colors duration-300 px-[clamp(1rem,2.5vw,1.75rem)]">{b}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ══ NOSOTROS ══════════════════════════════════════ */}
      <section id="nosotros" className="section-y bg-[#0C0210] text-white scroll-mt-14 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#D2006E]/10 blur-3xl pointer-events-none"/>
        <div className="relative max-w-7xl mx-auto gutter grid md:grid-cols-[1.05fr_1fr] gap-[clamp(2.5rem,6vw,5rem)] items-center">
          <div className="glam-reveal order-2 md:order-1">
            <p className="glam-eyebrow on-dark left mb-5">Nuestra esencia</p>
            <h2 className="glam-title fs-h2 font-bold mb-6">
              {aboutLine1}{aboutLine2 && <> <em className="italic font-normal text-[#FF4DA6]">{aboutLine2}</em></>}
            </h2>
            <p className="text-white/70 fs-lead max-w-md mb-8">{general?.aboutText||'En GLAM Cosmetic encontrarás los mejores productos de maquillaje y cuidado personal.'}</p>
            <ul className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 max-w-md mb-9">
              {BENEFITS.map(({ icon: Icon, title }) => (
                <li key={title} className="flex items-center gap-2.5 text-sm text-white/80">
                  <Icon size={16} className="text-[#FF4DA6] flex-shrink-0" strokeWidth={1.7}/>{title}
                </li>
              ))}
            </ul>
            <a href="/products/" className="inline-flex items-center gap-3 bg-white text-[#0C0210] text-xs font-bold tracking-[0.18em] uppercase px-8 py-4 rounded-full hover:bg-[#FF4DA6] hover:text-white transition-all duration-300">
              Ver productos <ArrowRight size={15}/>
            </a>
          </div>
          <div className="relative glam-reveal glam-reveal-d2 order-1 md:order-2 mx-auto" style={{width:'min(30rem, 86%, 56svh)'}}>
            {/* Marco decorativo desplazado */}
            <div className="absolute inset-0 translate-x-3 translate-y-3 md:translate-x-5 md:translate-y-5 rounded-card border border-[#D2006E]/50"/>
            <div className="relative aspect-[4/5] rounded-card overflow-hidden shadow-2xl shadow-black/40">
              <img src={general?.aboutImage||IMG.rostro} alt={altFor(general?.aboutImage||IMG.rostro, 'Equipo y productos de GLAM Cosmetic')} className="w-full h-full object-cover" loading="lazy"/>
            </div>
            {/* Sello */}
            <div className="absolute -bottom-5 -left-3 md:-left-8 bg-white text-[#0C0210] rounded-2xl shadow-xl px-5 py-4 flex items-center gap-3">
              <span className="glam-title text-3xl font-bold text-[#D2006E] leading-none">{BRANDS.length}+</span>
              <span className="text-xs leading-tight font-semibold">marcas de<br/>K-beauty</span>
            </div>
          </div>
        </div>
      </section>

      {/* ══ CTA FINAL ════════════════════════════════════ */}
      <section className="relative section-y text-center overflow-hidden flex items-center justify-center" style={{minHeight:'min(26rem, 72svh)'}}>
        <div className="absolute inset-0 overflow-hidden">
          {cta?.src ? (
            <>
              <div ref={ctaBgRef} className="absolute inset-[-20%] bg-cover bg-center" role="presentation"
                style={{ backgroundImage:`url(${cta.src})`, willChange:'transform' }}/>
              <div className="absolute inset-0" style={{background:`rgba(12,2,16,${(cta.overlayOpacity||40)/100})`}}/>
            </>
          ) : (
            <>
              <div className="absolute inset-0 glam-bg-fixed bg-cover bg-center" role="presentation"
                style={{ backgroundImage: `url(${IMG.fondoCta})`, backgroundAttachment: 'fixed' }}/>
              <div className="absolute inset-0" style={{ background: `rgba(12,2,16,${(cta?.overlayOpacity ?? 45) / 100})` }}/>
            </>
          )}
          <div className="absolute inset-0" style={{background:'radial-gradient(ellipse 50% 60% at center, rgba(12,2,16,.55), rgba(12,2,16,.15) 70%, transparent), radial-gradient(ellipse at center, rgba(210,0,110,.15), transparent 70%)'}}/>
        </div>

        <div className="relative z-10 gutter glam-reveal">
          <p className="glam-eyebrow on-dark mb-5">{cta?.eyebrow||'Explorar'}</p>
          <h2 className="glam-title fs-display font-bold text-white">
            {cta?.title||'Tu look,'}
            <span className="block italic font-normal text-[#FF4DA6]">{cta?.titleItalic||'perfecto.'}</span>
          </h2>
          <a href="/products/"
            className="mt-[clamp(1.75rem,5svh,2.75rem)] inline-flex items-center gap-3 bg-[#D2006E] text-white text-xs font-bold tracking-[0.2em] uppercase px-10 py-4 rounded-full hover:bg-[#E5108A] transition-all duration-500 shadow-lg shadow-[#D2006E]/35 hover:-translate-y-0.5">
            <Sparkles size={15}/>{cta?.buttonText||'Ver productos'}
          </a>
        </div>
      </section>
      </main>

      {/* ══ FOOTER ═══════════════════════════════════════ */}
      <footer className="bg-[#0C0210] text-white/65 pt-[clamp(3rem,8svh,4.5rem)] pb-8 gutter">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-10">
          <div className="col-span-2 glam-reveal">
            <img src="/glamblancoadmin.svg" alt="GLAM" width="110" height="32" className="h-8 w-auto mb-1" loading="lazy"/>
            <p className="glam-title italic text-[#FF4DA6] text-lg">Cosmetic</p>
            <p className="text-sm leading-relaxed max-w-xs mt-4">Maquillaje y belleza premium. Calidad, glamour y los mejores productos para que brilles siempre.</p>
            <div className="flex gap-2 mt-5 -ml-2.5">
              <a href={general?.instagramUrl||'#'} aria-label="Instagram" target="_blank" rel="noreferrer" className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 hover:text-[#FF4DA6] transition-colors"><Instagram size={18} strokeWidth={1.5}/></a>
              <a href={general?.facebookUrl||'#'}  aria-label="Facebook"  target="_blank" rel="noreferrer" className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 hover:text-[#FF4DA6] transition-colors"><Facebook  size={18} strokeWidth={1.5}/></a>
            </div>
          </div>
          <div className="glam-reveal glam-reveal-d1">
            <p className="text-white text-xs tracking-[0.2em] uppercase font-bold mb-4">Navegación</p>
            <ul className="space-y-1 text-sm">
              {[['Inicio','/'],['Productos','/products/'],['Nosotros','#nosotros']].map(([l,p])=>(
                <li key={l}><a href={p} className="inline-block py-1 hover:text-[#FF4DA6] transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
          <div className="glam-reveal glam-reveal-d2">
            <p className="text-white text-xs tracking-[0.2em] uppercase font-bold mb-4">Contacto</p>
            <ul className="space-y-2 text-sm">
              <li><a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="hover:text-[#FF4DA6] transition-colors">WhatsApp {WHATSAPP_DISPLAY}</a></li>
              <li>Envío a domicilio</li><li>Retiro en tienda</li>
            </ul>
            <p className="mt-5 flex items-center gap-2 text-xs"><MapPin size={14} className="text-[#FF4DA6] flex-shrink-0"/>Argentina</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-2 text-xs">
          <p>© {year} GLAM Cosmetic. Todos los derechos reservados.</p>
          <p>Belleza · Glamour · Argentina</p>
        </div>
      </footer>
    </div>
  );
}
