import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Volume2, VolumeX } from 'lucide-react';

// Solo un reel suena/reproduce a la vez en toda la página
const PLAY_EVENT = 'glam:reel-play';

function ReelCard({ reel, index }) {
  const videoRef = useRef(null);
  const cardRef  = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted,   setMuted]   = useState(true);
  const [failed,  setFailed]  = useState(false);

  // Pausar si otro reel empieza
  useEffect(() => {
    const onOther = e => {
      if (e.detail !== reel.id && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause(); setPlaying(false);
      }
    };
    window.addEventListener(PLAY_EVENT, onOther);
    return () => window.removeEventListener(PLAY_EVENT, onOther);
  }, [reel.id]);

  // Pausar si el reel sale de la pantalla
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause(); setPlaying(false);
      }
    }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = videoRef.current; if (!v || failed) return;
    if (v.paused) {
      window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: reel.id }));
      v.play().then(() => setPlaying(true)).catch(() => setFailed(true));
    } else { v.pause(); setPlaying(false); }
  };
  const toggleMute = e => {
    e.stopPropagation();
    const v = videoRef.current; if (!v) return;
    v.muted = !v.muted; setMuted(v.muted);
  };

  return (
    <li ref={cardRef} className={`glam-reveal glam-reveal-d${Math.min(index + 1, 4)} snap-start shrink-0 w-[clamp(10.5rem,42vw,15rem)] md:w-[clamp(12rem,19vw,15rem)]`}>
      <div role="button" tabIndex={0} onClick={toggle}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
        aria-label={`${playing ? 'Pausar' : 'Reproducir'} ${reel.title || `reel ${index + 1}`}`}
        className="group relative block w-full aspect-[9/16] max-h-[72svh] rounded-card overflow-hidden bg-[#1a0d1f] cursor-pointer ring-1 ring-white/10 hover:ring-[#D2006E]/60 shadow-xl shadow-black/40 transition-all duration-500 hover:-translate-y-1">
        {/* Sin miniatura: se carga solo la información del video y se muestra el cuadro del segundo 1 */}
        <video ref={videoRef} src={reel.thumb ? reel.src : `${reel.src}#t=1`} poster={reel.thumb || undefined}
          muted loop playsInline preload={reel.thumb ? 'none' : 'metadata'}
          onEnded={() => setPlaying(false)} onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"/>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10 pointer-events-none"/>

        {!playing && !failed && (
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white transition-transform duration-300 group-hover:scale-110">
              <Play size={22} className="ml-1" fill="currentColor"/>
            </span>
          </span>
        )}
        {failed && (
          <span className="absolute inset-0 flex items-center justify-center text-center text-xs text-white/70 px-4 pointer-events-none">Este video no está disponible</span>
        )}

        {reel.title && <p className="absolute left-3 right-12 bottom-3 text-white text-sm font-semibold leading-snug line-clamp-2 pointer-events-none">{reel.title}</p>}

        <button type="button" onClick={toggleMute} aria-label={muted ? 'Activar sonido' : 'Silenciar'}
          className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm border border-white/20 text-white flex items-center justify-center hover:bg-black/65 transition-colors">
          {muted ? <VolumeX size={15}/> : <Volume2 size={15}/>}
        </button>
      </div>
    </li>
  );
}

// Sección de reels de la portada. Se arma con lo cargado en Admin → Configuración → Reels.
export default function ReelsSection({ reels = [], eyebrow = 'Descubrí', title = 'GLAM en acción' }) {
  const trackRef = useRef(null);
  const visible = reels.filter(r => r.visible !== false && r.src);
  if (visible.length === 0) return null;

  const scrollBy = dir => {
    const t = trackRef.current; if (!t) return;
    t.scrollBy({ left: dir * Math.max(t.clientWidth * 0.8, 240), behavior: 'smooth' });
  };

  const words = title.trim().split(' ');
  const plain = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  const accent = words.slice(-1).join(' ');

  return (
    <section aria-label="Reels" className="section-y bg-[#0C0210] text-white overflow-hidden relative">
      <div className="absolute -bottom-40 -right-32 w-[28rem] h-[28rem] rounded-full bg-[#D2006E]/10 blur-3xl pointer-events-none"/>
      <div className="relative max-w-7xl mx-auto gutter flex items-end justify-between gap-6 mb-[clamp(1.75rem,4svh,2.75rem)] glam-reveal">
        <div>
          <p className="glam-eyebrow on-dark left mb-4">{eyebrow}</p>
          <h2 className="glam-title fs-h2 font-bold">
            {plain}{plain && ' '}<em className="italic font-normal text-[#FF4DA6]">{accent}</em>
          </h2>
        </div>
        {visible.length > 2 && (
          <div className="hidden md:flex gap-2">
            <button type="button" onClick={() => scrollBy(-1)} aria-label="Reels anteriores"
              className="w-11 h-11 rounded-full border border-white/20 text-white/80 flex items-center justify-center hover:bg-white/10 hover:text-white transition-colors"><ChevronLeft size={18}/></button>
            <button type="button" onClick={() => scrollBy(1)} aria-label="Más reels"
              className="w-11 h-11 rounded-full border border-white/20 text-white/80 flex items-center justify-center hover:bg-white/10 hover:text-white transition-colors"><ChevronRight size={18}/></button>
          </div>
        )}
      </div>

      <ul ref={trackRef}
        className="relative flex gap-3 md:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ paddingInline: 'max(var(--gutter), calc((100vw - 80rem) / 2 + var(--gutter)))', scrollPaddingInline: 'max(var(--gutter), calc((100vw - 80rem) / 2 + var(--gutter)))' }}>
        {visible.map((r, i) => <ReelCard key={r.id || i} reel={r} index={i}/>)}
      </ul>
    </section>
  );
}
