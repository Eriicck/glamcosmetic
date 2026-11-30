import React, { useState } from 'react';
import {
  Settings, Image, Video, Plus, Trash2, ChevronUp, ChevronDown, Film, FileImage, Layout, Layers, Upload, Link,
} from 'lucide-react';
import { S, Field, Toggle, UploadInput, MediaField, PageHeader } from './ui';
import { uploadToCloudinary } from '../../lib/firebase';
import { uid, URRIOLA_REELS } from '../../lib/siteConfig';
import { WHATSAPP_DISPLAY } from '../../lib/data';

// ─── SETTINGS DRAWER ──────────────────────────────────────
export default function AppearanceSection({ config, onChange }) {
  const [tab, setTab] = useState('hero');
  const h = config.hero    || {};
  const c = config.cta     || {};
  const g = config.general || {};

  const uHero = (k, v) => onChange({ ...config, hero:    { ...h, [k]: v } });
  const uCta  = (k, v) => onChange({ ...config, cta:     { ...c, [k]: v } });
  const uGen  = (k, v) => onChange({ ...config, general: { ...g, [k]: v } });

  const TABS = [
    { id: 'hero',      label: 'Portada',   icon: FileImage },
    { id: 'cta',       label: 'Cierre',    icon: Layout },
    { id: 'editorial', label: 'Editorial', icon: Layers },
    { id: 'reels',     label: 'Reels',     icon: Film },
    { id: 'general',   label: 'General',   icon: Settings },
  ];

  return (
    <div>
      <PageHeader title="Apariencia" subtitle="Textos, fotos y secciones de la portada. Toca Guardar para publicar los cambios."/>
      {/* Pestañas */}
      <div role="tablist" className="flex gap-1 p-1 bg-gray-100 rounded-xl overflow-x-auto [scrollbar-width:none] mb-6">
        {TABS.map(t => { const Icon = t.icon; return (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`flex-1 min-w-max flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all
              ${tab === t.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>
            <Icon size={14}/>{t.label}
          </button>
        );})}
      </div>
      <div className="space-y-6">

          {/* ── HERO ── */}
          {tab === 'hero' && (
            <>
              {/* Selector de modo */}
              <div className={S.card}>
                <label className={S.label}>Modo del Hero</label>
                <div className="flex gap-3 mt-2">
                  {[
                    { val: 'slides', icon: <Image size={16}/>,  label: 'Slideshow de imágenes' },
                    { val: 'video',  icon: <Video size={16}/>,  label: 'Video de fondo (mp4/webm)' },
                  ].map(m => (
                    <button key={m.val} onClick={() => uHero('mode', m.val)}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border-2 transition-all
                        ${h.mode === m.val ? 'border-[#D2006E] bg-[#D2006E] text-white' : 'border-pink-200 text-gray-500 hover:border-[#D2006E] hover:text-[#D2006E]'}`}>
                      {m.icon} {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SLIDES mode */}
              {h.mode !== 'video' && (
                <div className={S.card + ' space-y-4'}>
                  <div className="flex items-center justify-between">
                    <label className={S.label}>Imágenes del slideshow</label>
                    <button onClick={() => uHero('slides', [...(h.slides||[]), { id: uid(), src: '' }])}
                      className={`${S.btn} ${S.btnPrimary} text-xs`}><Plus size={12}/> Agregar</button>
                  </div>
                  {(h.slides || []).map((slide, idx) => (
                    <div key={slide.id} className="bg-pink-50 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-gray-500">Slide {idx + 1}</span>
                        <div className="flex gap-1">
                          <button onClick={() => { const arr=[...(h.slides||[])],j=idx-1; if(j>=0){[arr[idx],arr[j]]=[arr[j],arr[idx]]; uHero('slides',arr);} }}
                            disabled={idx===0} className="p-1 text-gray-400 hover:text-[#D2006E] disabled:opacity-20"><ChevronUp size={14}/></button>
                          <button onClick={() => { const arr=[...(h.slides||[])],j=idx+1; if(j<arr.length){[arr[idx],arr[j]]=[arr[j],arr[idx]]; uHero('slides',arr);} }}
                            disabled={idx===(h.slides||[]).length-1} className="p-1 text-gray-400 hover:text-[#D2006E] disabled:opacity-20"><ChevronDown size={14}/></button>
                          <button onClick={() => uHero('slides', (h.slides||[]).filter((_,i)=>i!==idx))} className={S.btnDanger}><Trash2 size={13}/></button>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Link size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"/>
                          <input className={`${S.input} pl-7 text-xs`} placeholder="URL de imagen..."
                            value={slide.src} onChange={e => uHero('slides', (h.slides||[]).map((s,i)=>i===idx?{...s,src:e.target.value}:s))} />
                        </div>
                        <label className={`${S.btn} ${S.btnGhost} text-xs cursor-pointer flex-shrink-0 px-3`}>
                          <Upload size={12}/>
                          <input type="file" accept="image/*" className="hidden" onChange={async e => {
                            const f=e.target.files[0]; if(!f) return;
                            try { const url=await uploadToCloudinary(f); uHero('slides',(h.slides||[]).map((s,i)=>i===idx?{...s,src:url}:s)); }
                            catch { alert('Error subiendo imagen'); }
                            e.target.value='';
                          }}/>
                        </label>
                      </div>
                      {slide.src && <img src={slide.src} alt="Vista previa de la imagen de portada" className="w-full h-20 object-cover rounded-lg" onError={e=>e.target.style.display='none'}/>}
                    </div>
                  ))}
                  <Field label={`Intervalo entre slides — ${(h.slideInterval||5000)/1000}s`}>
                    <input type="range" min={2000} max={12000} step={500} value={h.slideInterval||5000}
                      onChange={e => uHero('slideInterval', Number(e.target.value))} className="w-full accent-[#D2006E]" />
                  </Field>
                </div>
              )}

              {/* VIDEO mode */}
              {h.mode === 'video' && (
                <div className={S.card}>
                  <MediaField
                    label="Video de fondo del Hero (.mp4 / .webm)"
                    value={h.videoSrc || ''} typeValue="video"
                    onTypeChange={() => {}} onSrcChange={v => uHero('videoSrc', v)}
                    hideColor
                    hint="Recomendado: video corto en bucle, sin audio. Sube a Cloudinary o pega la URL directa."
                  />
                </div>
              )}

              {/* Overlay y textos — siempre visibles */}
              <div className={S.card + ' space-y-4'}>
                <Field label={`Opacidad del overlay oscuro — ${h.overlayOpacity||50}%`}>
                  <input type="range" min={0} max={85} value={h.overlayOpacity||50}
                    onChange={e => uHero('overlayOpacity', Number(e.target.value))} className="w-full accent-[#D2006E]" />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Frase superior"><input className={S.input} value={h.tagline||''} onChange={e=>uHero('tagline',e.target.value)} placeholder="Belleza · Poder"/></Field>
                  <Field label="Título"><input className={S.input} value={h.title||''} onChange={e=>uHero('title',e.target.value)} placeholder="GLAM"/></Field>
                  <Field label="Subtítulo cursiva"><input className={S.input} value={h.titleSub||''} onChange={e=>uHero('titleSub',e.target.value)} placeholder="Cosmetic"/></Field>
                  <Field label="Frase hero"><input className={S.input} value={h.subtitle||''} onChange={e=>uHero('subtitle',e.target.value)} placeholder="Tu glamour, sin límites"/></Field>
                </div>
              </div>
            </>
          )}

          {/* ── CTA ── */}
          {tab === 'cta' && (
            <div className={S.card + ' space-y-5'}>
              <MediaField label='Fondo sección CTA final'
                value={c.src||''} typeValue={c.type||'color'}
                onTypeChange={v=>uCta('type',v)} onSrcChange={v=>uCta('src',v)} />
              {c.type !== 'color' && (
                <Field label={`Opacidad overlay — ${c.overlayOpacity||40}%`}>
                  <input type="range" min={0} max={85} value={c.overlayOpacity||40}
                    onChange={e=>uCta('overlayOpacity',Number(e.target.value))} className="w-full accent-[#D2006E]" />
                </Field>
              )}
              <div className="grid grid-cols-2 gap-4">
                <Field label="Frase superior"><input className={S.input} value={c.eyebrow||''} onChange={e=>uCta('eyebrow',e.target.value)}/></Field>
                <Field label="Título"><input className={S.input} value={c.title||''} onChange={e=>uCta('title',e.target.value)}/></Field>
                <Field label="Título cursiva"><input className={S.input} value={c.titleItalic||''} onChange={e=>uCta('titleItalic',e.target.value)}/></Field>
                <Field label="Texto botón"><input className={S.input} value={c.buttonText||''} onChange={e=>uCta('buttonText',e.target.value)}/></Field>
              </div>
            </div>
          )}

          {/* ── EDITORIAL ── */}
          {tab === 'editorial' && (() => {
            const eds = config.editorial || [];
            const upd = nw => onChange({ ...config, editorial: nw });
            const edit   = (i,k,v) => upd(eds.map((e,idx)=>idx===i?{...e,[k]:v}:e));
            const remove = i => upd(eds.filter((_,idx)=>idx!==i));
            const move   = (i,d) => { const arr=[...eds],j=i+d; if(j<0||j>=arr.length)return; [arr[i],arr[j]]=[arr[j],arr[i]]; upd(arr); };
            const add    = () => upd([...eds,{id:uid(),img:'',label:'Ver más',tag:'Nuevo',link:'/products/'}]);
            return (
              <div className="space-y-5">
                <div className={S.card}>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Frase superior"><input className={S.input} value={config.editorialEyebrow||''} onChange={e=>onChange({...config,editorialEyebrow:e.target.value})}/></Field>
                    <Field label="Título"><input className={S.input} value={config.editorialTitle||''} onChange={e=>onChange({...config,editorialTitle:e.target.value})}/></Field>
                  </div>
                </div>
                {eds.map((ed,i)=>(
                  <div key={ed.id} className={S.card}>
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col gap-1 mt-1">
                        <button onClick={()=>move(i,-1)} className="text-gray-300 hover:text-[#D2006E]"><ChevronUp size={14}/></button>
                        <span className="text-[11px] md:text-[10px] text-center text-gray-300 font-bold">{i+1}</span>
                        <button onClick={()=>move(i,1)} className="text-gray-300 hover:text-[#D2006E]"><ChevronDown size={14}/></button>
                      </div>
                      {ed.img && <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 border border-pink-100"><img src={ed.img} className="w-full h-full object-cover" alt={`Vista previa: ${ed.label||'editorial'}`}/></div>}
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <Field label="URL imagen"><input className={S.input} value={ed.img||''} onChange={e=>edit(i,'img',e.target.value)} placeholder="https://..."/></Field>
                        <Field label="Etiqueta"><input className={S.input} value={ed.tag||''} onChange={e=>edit(i,'tag',e.target.value)} placeholder="Más vendido"/></Field>
                        <Field label="Botón"><input className={S.input} value={ed.label||''} onChange={e=>edit(i,'label',e.target.value)}/></Field>
                        <Field label="Link"><input className={S.input} value={ed.link||''} onChange={e=>edit(i,'link',e.target.value)} placeholder="/products/"/></Field>
                      </div>
                      <button onClick={()=>remove(i)} className={S.btnDanger}><Trash2 size={14}/></button>
                    </div>
                  </div>
                ))}
                <button onClick={add} className={`${S.btn} ${S.btnGhost} w-full justify-center border-dashed text-xs`}><Plus size={13}/> Agregar tarjeta</button>
              </div>
            );
          })()}

          {/* ── REELS ── */}
          {tab === 'reels' && (() => {
            const reels = config.reels || [];
            const upd  = nw => onChange({ ...config, reels: nw });
            const edit = (i,k,v) => upd(reels.map((r,idx)=>idx===i?{...r,[k]:v}:r));
            const add  = () => upd([...reels,{id:uid(),title:'',thumb:'',src:'',visible:true}]);
            const move = (i,d) => { const j=i+d; if(j<0||j>=reels.length) return; const nw=[...reels]; [nw[i],nw[j]]=[nw[j],nw[i]]; upd(nw); };
            const missingUrriola = URRIOLA_REELS.filter(u => !reels.some(r => r.src === u.src));
            const addUrriola = () => upd([...reels, ...missingUrriola.map(u => ({ ...u, id: uid() }))]);
            return (
              <div className="space-y-5">
                <p className="text-xs text-gray-500 bg-pink-50 border border-pink-100 rounded-lg px-3 py-2">
                  Los reels aparecen en la portada, antes de "Marcas". Después de hacer cambios, toca <strong>Guardar</strong> (arriba a la derecha).
                </p>
                <div className={S.card}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Frase superior"><input className={S.input} placeholder="Descubrí" value={config.reelsEyebrow||''} onChange={e=>onChange({...config,reelsEyebrow:e.target.value})}/></Field>
                    <Field label="Título" hint="La última palabra se muestra en rosa cursiva."><input className={S.input} placeholder="GLAM en acción" value={config.reelsTitle||''} onChange={e=>onChange({...config,reelsTitle:e.target.value})}/></Field>
                  </div>
                </div>

                {missingUrriola.length > 0 && (
                  <button onClick={addUrriola} className={`${S.btn} ${S.btnPrimary} w-full justify-center text-xs`}>
                    <Film size={14}/> Cargar {missingUrriola.length === URRIOLA_REELS.length ? 'los' : 'los faltantes de los'} {URRIOLA_REELS.length} reels de Urriola
                  </button>
                )}

                {reels.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <Film size={32} className="mx-auto mb-3 opacity-30"/>
                    <p className="text-sm">Todavía no hay reels.</p>
                  </div>
                )}

                {reels.map((r,i)=>(
                  <div key={r.id} className={S.card}>
                    <div className="flex gap-4">
                      <div className="w-16 sm:w-20 aspect-[9/16] rounded-lg bg-gray-900 overflow-hidden flex-shrink-0 relative">
                        {r.thumb
                          ? <img src={r.thumb} className="w-full h-full object-cover" alt={`Miniatura del reel ${r.title||i+1}`}/>
                          : r.src ? <video src={r.src} muted playsInline preload="metadata" className="w-full h-full object-cover"/>
                          : <Film size={18} className="absolute inset-0 m-auto text-white/30"/>}
                        <span className="absolute top-1 left-1 text-[10px] font-bold bg-black/60 text-white rounded px-1.5">{i+1}</span>
                      </div>
                      <div className="flex-1 min-w-0 space-y-3">
                        <Field label="Título (opcional)"><input className={S.input} placeholder="Ej: Rutina de 3 pasos" value={r.title||''} onChange={e=>edit(i,'title',e.target.value)}/></Field>
                        <UploadInput label="Video (.mp4 / .webm, vertical)" value={r.src} onChange={v=>edit(i,'src',v)} accept="video/mp4,video/webm,video/quicktime" placeholder="https://… o sube el archivo"/>
                        <UploadInput label="Miniatura (opcional)" value={r.thumb} onChange={v=>edit(i,'thumb',v)} accept="image/jpeg,image/png,image/webp" placeholder="https://… o sube una imagen"
                          hint="Imagen que se ve antes de reproducir. Si no pones una, se usa el primer cuadro del video."/>
                      </div>
                      <div className="flex flex-col gap-2 items-end flex-shrink-0">
                        <Toggle value={r.visible !== false} onChange={v=>edit(i,'visible',v)} label="Visible"/>
                        <div className="flex gap-1">
                          <button onClick={()=>move(i,-1)} disabled={i===0} aria-label="Subir en el orden" className="p-1.5 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50 disabled:opacity-30"><ChevronUp size={15}/></button>
                          <button onClick={()=>move(i,1)} disabled={i===reels.length-1} aria-label="Bajar en el orden" className="p-1.5 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50 disabled:opacity-30"><ChevronDown size={15}/></button>
                        </div>
                        <button onClick={()=>{ if (window.confirm('¿Quitar este reel?')) upd(reels.filter((_,idx)=>idx!==i)); }} aria-label="Quitar reel" className={S.btnDanger}><Trash2 size={14}/></button>
                      </div>
                    </div>
                  </div>
                ))}
                <button onClick={add} className={`${S.btn} ${S.btnGhost} w-full justify-center border-dashed text-xs`}><Plus size={13}/> Agregar reel</button>
              </div>
            );
          })()}

          {/* ── GENERAL ── */}
          {tab === 'general' && (
            <div className={S.card + ' space-y-5'}>
              <Field label="WhatsApp de la tienda" hint="Es el número que usan el checkout, el botón flotante y el pie de página. Para cambiarlo, pídelo en el código (src/lib/data.js).">
                <input className={S.input + ' bg-gray-50 text-gray-500 cursor-not-allowed'} value={WHATSAPP_DISPLAY} readOnly aria-readonly="true"/>
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Instagram URL"><input className={S.input} value={g.instagramUrl||''} onChange={e=>uGen('instagramUrl',e.target.value)} placeholder="https://instagram.com/..."/></Field>
                <Field label="Facebook URL"><input className={S.input} value={g.facebookUrl||''} onChange={e=>uGen('facebookUrl',e.target.value)} placeholder="https://facebook.com/..."/></Field>
              </div>
              <Field label="Color de marca">
                <div className="flex gap-2 items-center">
                  <input type="color" value={g.brandColor||'#D2006E'} onChange={e=>uGen('brandColor',e.target.value)} className="w-10 h-10 rounded-lg cursor-pointer border border-pink-200 p-0.5"/>
                  <input className={`${S.input} flex-1`} value={g.brandColor||'#D2006E'} onChange={e=>uGen('brandColor',e.target.value)}/>
                </div>
              </Field>
              <div className="border-t border-pink-100 pt-5 space-y-4">
                <p className={S.label}>Sección Nosotros</p>
                <Field label="Imagen URL">
                  <input className={S.input} value={g.aboutImage||''} onChange={e=>uGen('aboutImage',e.target.value)}/>
                  {g.aboutImage && <div className="mt-2 w-20 h-20 rounded-xl overflow-hidden border border-pink-100"><img src={g.aboutImage} className="w-full h-full object-cover" alt="Vista previa de la foto de Nosotros"/></div>}
                </Field>
                <Field label="Título"><input className={S.input} value={g.aboutTitle||''} onChange={e=>uGen('aboutTitle',e.target.value)}/></Field>
                <Field label="Texto"><textarea className={`${S.input} resize-none`} rows={3} value={g.aboutText||''} onChange={e=>uGen('aboutText',e.target.value)}/></Field>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}
