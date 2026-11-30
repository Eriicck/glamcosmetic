import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Trash2, Edit2, Eye, EyeOff, X, Save, ExternalLink, Package, ChevronLeft, ChevronRight,
  Tag, Percent, Upload, ImagePlus, Copy,
} from 'lucide-react';
import { S, Field, Toggle, NumericInput, PageHeader, Spinner } from './ui';
import { patchProduct, createProduct, deleteProduct, uploadToCloudinary } from '../../lib/firebase';
import { productUrl } from '../../lib/slug';

const PER_PAGE = 20;

const FILTERS = [
  ['all', 'Todos', () => true],
  ['offer', 'En oferta', p => p.inOffer],
  ['nostock', 'Sin stock', p => p.stock === false],
  ['lowstock', 'Poco stock', p => p.lowStock === true],
  ['hidden', 'Ocultos', p => p.visible === false],
];

const money = n => `$${Number(n || 0).toFixed(2)}`;
const lower = v => String(v || '').trim().toLowerCase();
const effective = p => (p.inOffer && Number(p.offerPrice) > 0 && Number(p.offerPrice) < Number(p.price)) ? Number(p.offerPrice) : Number(p.price || 0);

const EMPTY = {
  brand: '', name: '', price: 0, image: '', images: [], stock: true, inOffer: false, offerPrice: null,
  hasTon: false, tonValue: '', visible: true, lowStock: false, description: '', category: '',
};

// ── Panel lateral de edición ───────────────────────────────
function ProductEditor({ product, categories, onClose, onSaved, onToast }) {
  const isNew = !product.firebaseId;
  const [buf, setBuf]       = useState(() => ({ ...EMPTY, ...product, images: [...new Set([product.image, ...(product.images || [])].filter(Boolean))] }));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const set = (k, v) => setBuf(b => ({ ...b, [k]: v }));

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const pct = buf.inOffer && Number(buf.offerPrice) > 0 && Number(buf.price) > 0 && Number(buf.offerPrice) < Number(buf.price)
    ? Math.round((1 - Number(buf.offerPrice) / Number(buf.price)) * 100) : 0;

  const addImage = url => { const u = url.trim(); if (!u) return; set('images', [...new Set([...(buf.images || []), u])]); setNewUrl(''); };
  const removeImage = url => set('images', buf.images.filter(x => x !== url));
  const makeMain = url => set('images', [url, ...buf.images.filter(x => x !== url)]);
  const upload = async e => {
    const files = [...e.target.files]; if (!files.length) return;
    setUploading(true);
    try { for (const f of files) addImage(await uploadToCloudinary(f)); }
    catch { onToast('No se pudo subir la imagen. Pega un enlace mientras tanto.', 'error'); }
    finally { setUploading(false); e.target.value = ''; }
  };

  const save = async () => {
    if (!buf.name.trim()) { onToast('El producto necesita un nombre', 'error'); return; }
    setSaving(true);
    const images = buf.images || [];
    const { id: _id, firebaseId: _fb, createdAt: _c, updatedAt: _u, ...rest } = buf;
    const fields = { ...rest, name: buf.name.trim(), brand: buf.brand.trim(), image: images[0] || '', images,
      offerPrice: buf.inOffer ? Number(buf.offerPrice) || null : null };
    try {
      if (isNew) await createProduct(fields);
      else await patchProduct(product.firebaseId, fields);
      onToast(isNew ? 'Producto creado' : 'Cambios guardados — ya se ven en la tienda');
      onSaved();
    } catch (err) {
      console.error(err); onToast('No se pudo guardar. Revisa tu conexión.', 'error');
    } finally { setSaving(false); }
  };

  const catOptions = [...new Set([...categories.map(lower), lower(buf.category)].filter(Boolean)), 'otro'];

  return (
    <div className="fixed inset-0 z-[70] flex" role="dialog" aria-modal="true" aria-label={isNew ? 'Nuevo producto' : `Editar ${product.name}`}>
      <div className="glam-fade fixed inset-0 bg-gray-900/40 backdrop-blur-[2px]" onClick={onClose}/>
      <div className="glam-slide-in relative ml-auto w-full max-w-xl h-[100dvh] bg-[#FAF7F9] shadow-2xl flex flex-col">
        <header className="flex items-center justify-between gap-3 px-5 sm:px-6 h-16 bg-white border-b border-gray-100 flex-shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">{isNew ? 'Nuevo producto' : 'Editar producto'}</p>
            <p className="font-semibold text-gray-900 truncate">{buf.name || 'Sin nombre'}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700"><X size={18}/></button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <section className={S.card + ' space-y-4'}>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Nombre"><input className={S.input} value={buf.name} onChange={e => set('name', e.target.value)} placeholder="Ej: Lip Tint 06 Red"/></Field>
              <Field label="Marca"><input className={S.input} value={buf.brand} onChange={e => set('brand', e.target.value)} placeholder="Ej: ROMAND"/></Field>
            </div>
            <Field label="Categoría">
              <select className={S.input} value={lower(buf.category)} onChange={e => set('category', e.target.value)}>
                <option value="">Elegir…</option>
                {catOptions.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
              </select>
            </Field>
            <Field label="Descripción" hint="Se muestra en la página del producto y en Google.">
              <textarea className={S.input + ' resize-y min-h-24'} rows={3} value={buf.description || ''} onChange={e => set('description', e.target.value)} placeholder="Qué es, para qué sirve, cómo se usa…"/>
            </Field>
          </section>

          <section className={S.card + ' space-y-4'}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2"><Tag size={15} className="text-[#D2006E]"/> Precio</h3>
              <Toggle value={buf.inOffer} onChange={v => set('inOffer', v)} label="En oferta"/>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Precio normal (USD)"><NumericInput value={buf.price} onChange={v => set('price', v)} placeholder="0.00"/></Field>
              {buf.inOffer && <Field label="Precio de oferta (USD)"><NumericInput value={buf.offerPrice || 0} onChange={v => set('offerPrice', v)} placeholder="0.00"/></Field>}
            </div>
            {pct > 0 && (
              <p className="flex items-center gap-2 text-sm bg-[#FDF4F8] text-[#D2006E] rounded-xl px-3 py-2.5 font-medium">
                <Percent size={14}/> {pct}% de descuento · la clienta ahorra {money(Number(buf.price) - Number(buf.offerPrice))}
              </p>
            )}
            {buf.inOffer && Number(buf.offerPrice) >= Number(buf.price) && Number(buf.price) > 0 && (
              <p className="text-xs text-amber-600">El precio de oferta debe ser menor al normal para que se aplique.</p>
            )}
          </section>

          <section className={S.card + ' space-y-4'}>
            <h3 className="font-semibold text-gray-900">Fotos</h3>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {(buf.images || []).map((url, i) => (
                <div key={url} className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
                  <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover"/>
                  {i === 0 && <span className="absolute top-1.5 left-1.5 text-[10px] font-semibold bg-gray-900/80 text-white px-1.5 py-0.5 rounded">Principal</span>}
                  <div className="absolute inset-x-1.5 bottom-1.5 flex gap-1 justify-end">
                    {i > 0 && <button onClick={() => makeMain(url)} className="text-[10px] font-semibold bg-white/95 text-gray-800 px-1.5 py-1 rounded-md shadow">Principal</button>}
                    <button onClick={() => removeImage(url)} aria-label="Quitar foto" className="w-6 h-6 bg-white/95 text-red-500 rounded-md shadow flex items-center justify-center"><X size={13}/></button>
                  </div>
                </div>
              ))}
              <label className={`aspect-square rounded-xl border-2 border-dashed border-gray-200 hover:border-[#D2006E] text-gray-400 hover:text-[#D2006E] flex flex-col items-center justify-center gap-1 cursor-pointer text-xs font-medium transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                {uploading ? <Spinner className="w-5 h-5"/> : <ImagePlus size={20}/>}
                {uploading ? 'Subiendo…' : 'Subir'}
                <input type="file" accept="image/*" multiple className="hidden" onChange={upload}/>
              </label>
            </div>
            <div className="flex gap-2">
              <input className={S.input} placeholder="…o pega el enlace de una imagen" value={newUrl} onChange={e => setNewUrl(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImage(newUrl); } }}/>
              <button onClick={() => addImage(newUrl)} disabled={!newUrl.trim()} className={`${S.btn} ${S.btnGhost} flex-shrink-0`}><Upload size={14}/> Agregar</button>
            </div>
          </section>

          <section className={S.card + ' space-y-4'}>
            <h3 className="font-semibold text-gray-900">Disponibilidad</h3>
            <div className="grid grid-cols-2 gap-4">
              <Toggle value={buf.visible !== false} onChange={v => set('visible', v)} label="Visible en la tienda"/>
              <Toggle value={buf.stock !== false} onChange={v => set('stock', v)} label="En stock"/>
              <Toggle value={!!buf.lowStock} onChange={v => set('lowStock', v)} label="Poco stock"/>
              <Toggle value={!!buf.hasTon} onChange={v => set('hasTon', v)} label="Tiene tono"/>
            </div>
            {buf.hasTon && <Field label="Tono / variante"><input className={S.input} value={buf.tonValue || ''} onChange={e => set('tonValue', e.target.value)} placeholder="Ej: Coral 03"/></Field>}
          </section>
        </div>

        <footer className="flex items-center gap-3 px-5 sm:px-6 py-4 bg-white border-t border-gray-100 flex-shrink-0" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {!isNew && (
            <a href={productUrl({ ...buf, id: product.firebaseId })} target="_blank" rel="noreferrer" className={`${S.btn} ${S.btnGhost} hidden sm:inline-flex`}>
              <ExternalLink size={14}/> Ver en tienda
            </a>
          )}
          <button onClick={onClose} className={`${S.btn} ${S.btnGhost} ml-auto`}>Cancelar</button>
          <button onClick={save} disabled={saving} className={`${S.btn} ${S.btnPrimary} min-w-32`}>
            {saving ? <><Spinner className="w-4 h-4 text-white"/> Guardando…</> : <><Save size={15}/> {isNew ? 'Crear producto' : 'Guardar'}</>}
          </button>
        </footer>
      </div>
    </div>
  );
}

function PriceCell({ p }) {
  const ef = effective(p), off = ef < Number(p.price);
  return <span className="whitespace-nowrap"><span className={`font-semibold ${off ? 'text-[#D2006E]' : 'text-gray-900'}`}>{money(ef)}</span>{off && <span className="ml-1.5 text-xs text-gray-400 line-through">{money(p.price)}</span>}</span>;
}

function StatusChips({ p }) {
  return (
    <span className="flex flex-wrap gap-1">
      {p.visible === false && <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Oculto</span>}
      {p.stock === false
        ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-600">Sin stock</span>
        : p.lowStock ? <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Poco stock</span>
        : <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">En stock</span>}
      {p.inOffer && effective(p) < Number(p.price) && <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-pink-50 text-[#D2006E]">Oferta</span>}
    </span>
  );
}

function Actions({ p, onToggleVisible, onDuplicate, onEdit, onRemove }) {
  return (
    <span className="flex items-center gap-0.5">
      <button onClick={() => onToggleVisible(p)} title={p.visible === false ? 'Mostrar en la tienda' : 'Ocultar de la tienda'} aria-label={p.visible === false ? 'Mostrar' : 'Ocultar'}
        className="p-2 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50">{p.visible === false ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
      <a href={productUrl({ ...p, id: p.firebaseId })} target="_blank" rel="noreferrer" title="Ver en la tienda" aria-label="Ver en la tienda" className="p-2 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50"><ExternalLink size={16}/></a>
      <button onClick={() => onDuplicate(p)} title="Duplicar" aria-label="Duplicar" className="p-2 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50"><Copy size={16}/></button>
      <button onClick={() => onEdit(p)} title="Editar" aria-label="Editar" className="p-2 rounded-lg text-gray-400 hover:text-[#D2006E] hover:bg-pink-50"><Edit2 size={16}/></button>
      <button onClick={() => onRemove(p)} title="Eliminar" aria-label="Eliminar" className={S.btnDanger}><Trash2 size={16}/></button>
    </span>
  );
}

// ── Sección Productos ──────────────────────────────────────
export default function ProductsSection({ products, loading, categories = [], onToast, initialFilter = 'all' }) {
  const [search, setSearch]   = useState('');
  const [filter, setFilter]   = useState(initialFilter && initialFilter !== 'new' ? initialFilter : 'all');
  const [cat, setCat]         = useState('');
  const [page, setPage]       = useState(1);
  const [editing, setEditing] = useState(() => initialFilter === 'new' ? { ...EMPTY, category: lower(categories[0] || '') } : null);
  const [selected, setSelected] = useState(() => new Set());


  const list = useMemo(() => {
    const q = lower(search);
    const fn = FILTERS.find(f => f[0] === filter)?.[2] || (() => true);
    return products.filter(p =>
      fn(p) && (!cat || lower(p.category) === cat) &&
      (!q || lower(p.name).includes(q) || lower(p.brand).includes(q)));
  }, [products, search, filter, cat]);

  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const pageList = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const allCats = [...new Set([...categories.map(lower), ...products.map(p => lower(p.category))].filter(Boolean))];

  const quick = async (p, key) => {
    const val = key === 'visible' ? p.visible === false : !(p[key] !== false);
    try { await patchProduct(p.firebaseId, { [key]: val }); }
    catch { onToast('No se pudo actualizar', 'error'); }
  };
  const remove = async p => {
    if (!window.confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) return;
    try { await deleteProduct(p.firebaseId); onToast('Producto eliminado'); }
    catch { onToast('No se pudo eliminar', 'error'); }
  };
  const removeSelected = async () => {
    if (!window.confirm(`¿Eliminar ${selected.size} productos? Esta acción no se puede deshacer.`)) return;
    const ids = [...selected]; setSelected(new Set());
    let ok = 0;
    for (const id of ids) { try { await deleteProduct(id); ok++; } catch (e) { console.error(e); } }
    onToast(`${ok} producto${ok === 1 ? '' : 's'} eliminado${ok === 1 ? '' : 's'}`);
  };
  const duplicate = p => setEditing({ ...p, firebaseId: null, id: null, name: `${p.name} (copia)` });
  const toggleSel = id => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allSelected = pageList.length > 0 && pageList.every(p => selected.has(p.firebaseId));
  const toggleAll = () => setSelected(s => { const n = new Set(s); pageList.forEach(p => allSelected ? n.delete(p.firebaseId) : n.add(p.firebaseId)); return n; });

  return (
    <div>
      <PageHeader title="Productos" subtitle={`${products.length} productos en la tienda`}
        actions={<button onClick={() => setEditing({ ...EMPTY, category: lower(categories[0] || '') })} className={`${S.btn} ${S.btnPrimary}`}><Plus size={16}/> Nuevo producto</button>}/>

      {/* Herramientas */}
      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input type="search" className={S.input + ' pl-10'} placeholder="Buscar por nombre o marca" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} aria-label="Buscar productos"/>
        </div>
        <select className={S.input + ' lg:w-52'} value={cat} onChange={e => { setCat(e.target.value); setPage(1); }} aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          {allCats.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
        </select>
      </div>
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] pb-1 mb-5">
        {FILTERS.map(([v, l, fn]) => {
          const n = products.filter(fn).length;
          return (
            <button key={v} onClick={() => { setFilter(v); setPage(1); }} aria-pressed={filter === v}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${filter === v ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}>
              {l} <span className="opacity-60">{n}</span>
            </button>
          );
        })}
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between gap-3 bg-gray-900 text-white rounded-xl px-4 py-3 mb-4 glam-fade">
          <span className="text-sm">{selected.size} seleccionado{selected.size === 1 ? '' : 's'}</span>
          <div className="flex gap-2">
            <button onClick={() => setSelected(new Set())} className="text-sm px-3 py-1.5 rounded-lg hover:bg-white/10">Cancelar</button>
            <button onClick={removeSelected} className="text-sm px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 font-semibold flex items-center gap-1.5"><Trash2 size={14}/> Eliminar</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Spinner/></div>
      ) : list.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-2xl py-16 text-center">
          <Package size={32} className="mx-auto text-gray-300 mb-3"/>
          <p className="text-sm font-medium text-gray-700">{products.length === 0 ? 'Todavía no hay productos' : 'No hay productos con ese filtro'}</p>
          {products.length === 0 && <button onClick={() => setEditing({ ...EMPTY })} className={`${S.btn} ${S.btnPrimary} mt-4`}><Plus size={15}/> Crear el primero</button>}
        </div>
      ) : (
        <>
          {/* Escritorio: tabla */}
          <div className="hidden md:block bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(16,24,40,.04)]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50/80 text-gray-500 text-xs">
                <tr>
                  <th className="w-10 pl-4 py-3 text-left"><input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Seleccionar página" className="w-4 h-4 accent-[#D2006E]"/></th>
                  <th className="py-3 px-3 text-left font-medium">Producto</th>
                  <th className="py-3 px-3 text-left font-medium">Categoría</th>
                  <th className="py-3 px-3 text-left font-medium">Precio</th>
                  <th className="py-3 px-3 text-left font-medium">Estado</th>
                  <th className="py-3 pr-3 text-right font-medium sr-only">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pageList.map(p => (
                  <tr key={p.firebaseId} className={`hover:bg-gray-50/60 ${p.visible === false ? 'opacity-60' : ''}`}>
                    <td className="pl-4"><input type="checkbox" checked={selected.has(p.firebaseId)} onChange={() => toggleSel(p.firebaseId)} aria-label={`Seleccionar ${p.name}`} className="w-4 h-4 accent-[#D2006E]"/></td>
                    <td className="py-3 px-3">
                      <button onClick={() => setEditing(p)} className="flex items-center gap-3 text-left group">
                        <span className="w-11 h-11 rounded-lg bg-[#FDF4F8] overflow-hidden flex-shrink-0 border border-gray-100">{p.image && <img src={p.image} alt="" className="w-full h-full object-cover" loading="lazy"/>}</span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-semibold text-[#D2006E] uppercase tracking-wide">{p.brand}</span>
                          <span className="block font-medium text-gray-900 group-hover:text-[#D2006E] line-clamp-1">{p.name}</span>
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-gray-600 capitalize">{p.category || '—'}</td>
                    <td className="py-3 px-3"><PriceCell p={p}/></td>
                    <td className="py-3 px-3"><StatusChips p={p}/></td>
                    <td className="py-3 pr-3"><span className="flex justify-end"><Actions p={p} onToggleVisible={p => quick(p, 'visible')} onDuplicate={duplicate} onEdit={setEditing} onRemove={remove}/></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Celular: tarjetas */}
          <ul className="md:hidden space-y-3">
            {pageList.map(p => (
              <li key={p.firebaseId} className={`${S.card} !p-3.5 ${p.visible === false ? 'opacity-60' : ''}`}>
                <div className="flex gap-3">
                  <input type="checkbox" checked={selected.has(p.firebaseId)} onChange={() => toggleSel(p.firebaseId)} aria-label={`Seleccionar ${p.name}`} className="w-4 h-4 mt-1 accent-[#D2006E] flex-shrink-0"/>
                  <button onClick={() => setEditing(p)} className="w-16 h-16 rounded-xl bg-[#FDF4F8] overflow-hidden flex-shrink-0 border border-gray-100">{p.image && <img src={p.image} alt="" className="w-full h-full object-cover" loading="lazy"/>}</button>
                  <button onClick={() => setEditing(p)} className="min-w-0 flex-1 text-left">
                    <span className="block text-[11px] font-semibold text-[#D2006E] uppercase tracking-wide">{p.brand}</span>
                    <span className="block text-sm font-medium text-gray-900 line-clamp-2 leading-snug">{p.name}</span>
                    <span className="block mt-1 text-sm"><PriceCell p={p}/></span>
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-gray-100">
                  <StatusChips p={p}/>
                  <Actions p={p} onToggleVisible={p => quick(p, 'visible')} onDuplicate={duplicate} onEdit={setEditing} onRemove={remove}/>
                </div>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <div className="flex items-center justify-between mt-5 text-sm text-gray-500">
              <span>Página {page} de {pages}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className={`${S.btn} ${S.btnGhost} !px-3`} aria-label="Página anterior"><ChevronLeft size={16}/></button>
                <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages} className={`${S.btn} ${S.btnGhost} !px-3`} aria-label="Página siguiente"><ChevronRight size={16}/></button>
              </div>
            </div>
          )}
        </>
      )}

      {editing && (
        <ProductEditor product={editing} categories={categories} onToast={onToast}
          onClose={() => setEditing(null)} onSaved={() => setEditing(null)}/>
      )}
    </div>
  );
}
