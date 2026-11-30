import React, { useState, useRef } from 'react';
import { Image, Video, Palette, Link, Upload, AlertCircle, Check, Percent } from 'lucide-react';
import { uploadToCloudinary } from '../../lib/firebase';
import { S } from './styles';
export { S };


// ─── ATOMS ────────────────────────────────────────────────
export function Field({ label, children, hint }) {
  return (
    <div>
      <label className={S.label}>{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1.5">{hint}</p>}
    </div>
  );
}

export function Toggle({ value, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={!!value} onClick={() => onChange(!value)}
      className="inline-flex items-center gap-2.5 group">
      <span className={`relative w-9 h-5 rounded-full transition-colors ${value ? 'bg-[#D2006E]' : 'bg-gray-200 group-hover:bg-gray-300'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-4' : ''}`}/>
      </span>
      <span className="text-sm text-gray-700">{label}</span>
    </button>
  );
}

export function Toast({ message, type = 'ok' }) {
  return (
    <div role="status" className={`glam-pop fixed bottom-24 md:bottom-6 left-1/2 md:left-auto md:right-6 -translate-x-1/2 md:translate-x-0 z-[999] flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl text-sm font-medium max-w-[calc(100vw-2rem)]
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-gray-900 text-white'}`}>
      {type === 'error' ? <AlertCircle size={15} /> : <Check size={15} />}
      {message}
    </div>
  );
}

// Input numérico sin bug del cero
export function NumericInput({ value, onChange, placeholder = '0', className }) {
  // Mientras se escribe se usa el texto tal cual; al salir del campo se convierte a número
  const [raw, setRaw] = useState(null); // null = no se está editando
  const shown = raw ?? (value === 0 || value === '' || value == null ? '' : String(value));
  return (
    <input type="text" inputMode="decimal" placeholder={placeholder} value={shown}
      className={className || S.input}
      onFocus={() => setRaw(value === 0 || value == null ? '' : String(value))}
      onChange={e => setRaw(e.target.value)}
      onBlur={() => {
        const n = parseFloat(String(raw ?? '').replace(',', '.'));
        onChange(isNaN(n) ? 0 : Math.max(0, n));
        setRaw(null);
      }}
    />
  );
}

// Badge de descuento en tiempo real
export function DiscountBadge({ price, offerPrice }) {
  const p = Number(price), o = Number(offerPrice);
  if (!p || !o || o >= p) return null;
  const pct = Math.round((1 - o / p) * 100);
  return (
    <span className="inline-flex items-center gap-1 bg-[#D2006E] text-white text-[12px] md:text-[10px] font-bold px-2.5 py-1 rounded-full ml-2 animate-pulse">
      <Percent size={9} /> -{pct}%
    </span>
  );
}

// ─── MEDIA FIELD — imagen / video + Cloudinary ─────────────
// Campo con enlace + botón "Subir" (Cloudinary)
export function UploadInput({ label, value, onChange, accept, placeholder, hint }) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const handleFile = async e => {
    const file = e.target.files[0]; if (!file) return;
    setErr(''); setUploading(true);
    try { onChange(await uploadToCloudinary(file)); }
    catch { setErr('No se pudo subir el archivo. Puede ser la configuración de Cloudinary; mientras tanto, pega un enlace.'); }
    finally { setUploading(false); e.target.value = ''; }
  };
  return (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Link size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input className={`${S.input} pl-8`} placeholder={placeholder} value={value || ''} onChange={e => onChange(e.target.value)}/>
        </div>
        <label className={`${S.btn} ${S.btnGhost} text-xs cursor-pointer flex-shrink-0 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
          {uploading
            ? <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
            : <Upload size={13}/>}
          {uploading ? 'Subiendo…' : 'Subir'}
          <input type="file" accept={accept} onChange={handleFile} className="hidden"/>
        </label>
      </div>
      {err && <p className="text-xs text-red-400 mt-1">{err}</p>}
    </Field>
  );
}

export function MediaField({ label, value, typeValue, onTypeChange, onSrcChange, hideColor = false, hint }) {
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState('');
  const fileRef = useRef(null);

  const types = hideColor ? ['image', 'video'] : ['image', 'video', 'color'];
  const accept = typeValue === 'video'
    ? 'video/mp4,video/webm,video/quicktime'
    : 'image/jpeg,image/png,image/webp,image/gif';

  const handleFile = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setUploadErr(''); setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      onSrcChange(url);
    } catch {
      setUploadErr('Error al subir. Verificá tu configuración de Cloudinary.');
    } finally { setUploading(false); e.target.value = ''; }
  };

  return (
    <div className="space-y-3">
      {label && <label className={S.label}>{label}</label>}

      {/* Selector de tipo */}
      <div className="flex gap-2 flex-wrap">
        {types.map(t => (
          <button key={t} onClick={() => onTypeChange(t)}
            className={`${S.btn} text-xs ${typeValue === t ? S.btnPrimary : S.btnGhost}`}>
            {t === 'image' ? <Image size={13} /> : t === 'video' ? <Video size={13} /> : <Palette size={13} />}
            {t === 'image' ? 'Imagen' : t === 'video' ? 'Video' : 'Color sólido'}
          </button>
        ))}
      </div>

      {typeValue !== 'color' && (
        <>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className={`${S.input} pl-8`}
                placeholder={typeValue === 'video' ? 'URL del video (.mp4 / .webm)' : 'URL de la imagen'}
                value={value || ''} onChange={e => onSrcChange(e.target.value)} />
            </div>
            <label className={`${S.btn} ${S.btnGhost} text-xs cursor-pointer flex-shrink-0 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
              {uploading
                ? <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                : <Upload size={13} />}
              {uploading ? 'Subiendo...' : 'Subir'}
              <input ref={fileRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
            </label>
          </div>
          {uploadErr && <p className="text-xs text-red-400 mt-1">{uploadErr}</p>}
          {hint && <p className="text-[12px] md:text-[10px] text-gray-400">{hint}</p>}
        </>
      )}

      {typeValue === 'color' && (
        <p className="text-xs text-gray-400 italic">Usará el fondo rosa suave de la sección</p>
      )}

      {/* Preview */}
      {value && typeValue === 'image' && (
        <div className="w-full h-28 rounded-xl overflow-hidden bg-pink-50 border border-pink-100">
          <img src={value} alt="Vista previa de la imagen" className="w-full h-full object-cover" onError={e => e.target.style.display = 'none'} />
        </div>
      )}
      {value && typeValue === 'video' && (
        <div className="w-full h-28 rounded-xl overflow-hidden bg-black flex items-center justify-center relative">
          <video src={value} muted playsInline className="h-full w-full object-contain" />
          <span className="absolute bottom-2 right-2 text-white/60 text-[12px] md:text-[10px] bg-black/50 px-2 py-0.5 rounded">Vista previa</span>
        </div>
      )}
    </div>
  );
}

// ─── Encabezado de cada sección ────────────────────────────
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Spinner({ className = 'w-7 h-7' }) {
  return (
    <svg className={`animate-spin text-[#D2006E] ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
    </svg>
  );
}
