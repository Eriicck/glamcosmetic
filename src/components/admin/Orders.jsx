import React, { useMemo, useState } from 'react';
import {
  Search, ChevronDown, Truck, Store, Phone, Mail, MapPin, MessageCircle,
  Trash2, Download, ShoppingBag, AlertCircle, StickyNote,
} from 'lucide-react';
import { updateOrderStatus, deleteOrder } from '../../lib/firebase';

// ── Estados del pedido ─────────────────────────────────────
const ORDER_STATUS = {
  pending:   { label: 'Pendiente',  chip: 'bg-amber-50 text-amber-700 border-amber-200',    dot: 'bg-amber-400' },
  confirmed: { label: 'Confirmado', chip: 'bg-sky-50 text-sky-700 border-sky-200',          dot: 'bg-sky-500' },
  shipped:   { label: 'Enviado',    chip: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500' },
  delivered: { label: 'Entregado',  chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  cancelled: { label: 'Cancelado',  chip: 'bg-gray-100 text-gray-500 border-gray-200',      dot: 'bg-gray-400' },
};
const STATUS_KEYS = Object.keys(ORDER_STATUS);

// ── Utilidades ─────────────────────────────────────────────
const money = n => `$${(Number(n) || 0).toFixed(2)}`;
const toDate = ts => ts?.toDate ? ts.toDate() : (ts?.seconds ? new Date(ts.seconds * 1000) : null);
const fmtDate = d => d ? d.toLocaleString('es-AR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recién';
const fullName = o => `${o.client?.nombre || ''} ${o.client?.apellido || ''}`.trim() || 'Sin nombre';
const itemsCount = o => (o.items || []).reduce((s, i) => s + (i.quantity || 0), 0);

// Teléfono argentino a formato WhatsApp (celulares: 54 + 9 + código de área + número)
//   11 2345-6789 · 011 15 2345-6789 · +54 11 2345-6789 · +54 9 11 2345-6789 → 5491123456789
function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('549')) return d;                  // ya está completo
  if (d.startsWith('54')) d = d.slice(2);             // +54 sin el 9
  if (d.startsWith('0')) d = d.slice(1);              // 0 de larga distancia
  if (d.length === 12) {                              // quitar el "15" de celular tras el código de área
    const p = [2, 3, 4].find(i => d.slice(i, i + 2) === '15');
    if (p !== undefined) d = d.slice(0, p) + d.slice(p + 2);
  }
  return d.length === 10 ? '549' + d : d;            // si no se reconoce, se deja como está
}

function exportCSV(orders) {
  const cols = ['Código', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Email', 'Entrega', 'Dirección', 'Artículos', 'Total USD', 'Notas'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = orders.map(o => [
    o.code || o.id, fmtDate(toDate(o.createdAt)), ORDER_STATUS[o.status]?.label || o.status, fullName(o),
    o.client?.telefono, o.client?.email, o.metodo === 'shipping' ? 'Envío' : 'Retiro',
    o.direccion ? [o.direccion.direccion, o.direccion.ciudad, o.direccion.estado].filter(Boolean).join(', ') : '',
    (o.items || []).map(i => `${i.quantity}x ${i.name}`).join(' | '), (Number(o.total) || 0).toFixed(2), o.notas,
  ].map(esc).join(','));
  const blob = new Blob(['﻿' + [cols.map(esc).join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `pedidos-glam-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click(); URL.revokeObjectURL(a.href);
}

// ── Tarjeta de un pedido ───────────────────────────────────
function OrderCard({ order, onToast }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const st = ORDER_STATUS[order.status] || ORDER_STATUS.pending;
  const phone = waNumber(order.client?.telefono);

  const changeStatus = async status => {
    setBusy(true);
    try { await updateOrderStatus(order.id, status); onToast(`Pedido ${order.code || ''} → ${ORDER_STATUS[status].label}`); }
    catch { onToast('No se pudo cambiar el estado', 'error'); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`¿Eliminar el pedido ${order.code || order.id}? Esta acción no se puede deshacer.`)) return;
    try { await deleteOrder(order.id); onToast('Pedido eliminado'); }
    catch { onToast('No se pudo eliminar', 'error'); }
  };

  return (
    <article className={`bg-white border rounded-2xl transition-shadow ${open ? 'border-[#D2006E]/40 shadow-md' : 'border-gray-100 hover:shadow-sm'}`}>
      {/* Resumen */}
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full text-left p-4 md:p-5 flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-2">
        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${st.dot}`} aria-hidden="true"/>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-bold tracking-wider text-[#D2006E]">{order.code || order.id.slice(0, 8)}</span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${st.chip}`}>{st.label}</span>
          </p>
          <p className="text-sm font-semibold text-gray-900 truncate mt-1">{fullName(order)}</p>
          <p className="text-xs text-gray-500 mt-0.5">{fmtDate(toDate(order.createdAt))} · {itemsCount(order)} {itemsCount(order) === 1 ? 'artículo' : 'artículos'} · {order.metodo === 'shipping' ? 'Envío' : 'Retiro'}</p>
        </div>
        <span className="text-base font-bold text-gray-900 ml-auto">{money(order.total)}</span>
        <ChevronDown size={18} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}/>
      </button>

      {/* Detalle */}
      {open && (
        <div className="border-t border-pink-50 p-4 md:p-5 grid md:grid-cols-[1.3fr_1fr] gap-6 glam-fade">
          {/* Productos */}
          <div>
            <p className="text-[11px] font-bold tracking-widest uppercase text-[#D2006E]/70 mb-3">Productos</p>
            <ul className="space-y-3">
              {(order.items || []).map((it, i) => (
                <li key={it.id || i} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-pink-50 border border-pink-100 flex-shrink-0">
                    {it.image && <img src={it.image} alt={it.name} className="w-full h-full object-cover" loading="lazy"/>}
                  </div>
                  <div className="min-w-0 flex-1">
                    {it.brand && <p className="text-[11px] font-bold uppercase tracking-wider text-[#D2006E]">{it.brand}</p>}
                    <p className="text-sm text-gray-800 leading-snug line-clamp-2">{it.name}</p>
                  </div>
                  <div className="text-right text-sm flex-shrink-0">
                    <p className="text-gray-500">{it.quantity} × {money(it.price)}</p>
                    <p className="font-bold text-gray-900">{money(it.quantity * it.price)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-3 border-t border-pink-50 flex justify-between text-sm">
              <span className="text-gray-500">Total</span><span className="font-bold text-gray-900">{money(order.total)} USD</span>
            </div>
          </div>

          {/* Cliente y acciones */}
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold tracking-widest uppercase text-[#D2006E]/70 mb-3">Cliente</p>
              <ul className="space-y-2 text-sm text-gray-700">
                {order.client?.telefono && <li className="flex items-center gap-2"><Phone size={14} className="text-gray-400"/><a href={`tel:${order.client.telefono}`} className="hover:text-[#D2006E]">{order.client.telefono}</a></li>}
                {order.client?.email && <li className="flex items-center gap-2"><Mail size={14} className="text-gray-400"/><a href={`mailto:${order.client.email}`} className="hover:text-[#D2006E] break-all">{order.client.email}</a></li>}
                <li className="flex items-start gap-2">
                  {order.metodo === 'shipping' ? <Truck size={14} className="text-gray-400 mt-0.5"/> : <Store size={14} className="text-gray-400 mt-0.5"/>}
                  <span>{order.metodo === 'shipping' ? 'Envío a domicilio' : 'Retiro en tienda'}</span>
                </li>
                {order.direccion && (
                  <li className="flex items-start gap-2"><MapPin size={14} className="text-gray-400 mt-0.5"/>
                    <span>{[order.direccion.direccion, order.direccion.ciudad, order.direccion.estado].filter(Boolean).join(', ')}</span></li>
                )}
                {order.notas && <li className="flex items-start gap-2"><StickyNote size={14} className="text-gray-400 mt-0.5"/><span className="italic">{order.notas}</span></li>}
              </ul>
            </div>

            <div>
              <label htmlFor={`st-${order.id}`} className="text-[11px] font-bold tracking-widest uppercase text-[#D2006E]/70 mb-2 block">Estado</label>
              <select id={`st-${order.id}`} value={order.status || 'pending'} disabled={busy} onChange={e => changeStatus(e.target.value)}
                className="w-full border border-pink-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#D2006E] disabled:opacity-50">
                {STATUS_KEYS.map(k => <option key={k} value={k}>{ORDER_STATUS[k].label}</option>)}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {phone && (
                <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hola ${order.client?.nombre || ''}, te escribimos de GLAM Cosmetic por tu pedido ${order.code || ''} 💄`)}`}
                  target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-[#25D366] text-white hover:brightness-95">
                  <MessageCircle size={15}/> Escribir a la clienta
                </a>
              )}
              <button onClick={remove} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-red-500 border border-red-100 hover:bg-red-50">
                <Trash2 size={14}/> Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

// ── Sección completa ───────────────────────────────────────
export default function OrdersSection({ orders, loading, error, onToast }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    const c = { all: orders.length };
    STATUS_KEYS.forEach(k => { c[k] = orders.filter(o => (o.status || 'pending') === k).length; });
    return c;
  }, [orders]);

  const sold = useMemo(() => orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + (Number(o.total) || 0), 0), [orders]);
  const monthSold = useMemo(() => {
    const now = new Date();
    return orders.filter(o => {
      const d = toDate(o.createdAt);
      return o.status !== 'cancelled' && d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).reduce((s, o) => s + (Number(o.total) || 0), 0);
  }, [orders]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(o =>
      (filter === 'all' || (o.status || 'pending') === filter) &&
      (!q || [o.code, fullName(o), o.client?.telefono, o.client?.email].some(v => String(v || '').toLowerCase().includes(q))));
  }, [orders, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight mb-1">Pedidos</h1>
          <p className="text-sm text-gray-500">Cada pedido enviado por WhatsApp desde la tienda queda guardado aquí.</p>
        </div>
        {orders.length > 0 && (
          <button onClick={() => exportCSV(list)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border border-pink-200 text-[#D2006E] hover:border-[#D2006E] hover:bg-pink-50">
            <Download size={14}/> Descargar Excel (CSV)
          </button>
        )}
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Pendientes',        value: counts.pending || 0, color: 'text-amber-600',   bg: 'bg-amber-50',  onClick: () => setFilter('pending') },
          { label: 'Total de pedidos',  value: counts.all,          color: 'text-[#D2006E]',   bg: 'bg-pink-50',   onClick: () => setFilter('all') },
          { label: 'Vendido este mes',  value: money(monthSold),    color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Vendido en total',  value: money(sold),         color: 'text-violet-600',  bg: 'bg-violet-50' },
        ].map(s => (
          <button key={s.label} onClick={s.onClick} disabled={!s.onClick}
            className={`rounded-xl p-4 ${s.bg} text-left ${s.onClick ? 'hover:scale-[1.02] transition-transform' : 'cursor-default'}`}>
            <p className={`text-2xl md:text-3xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-1 font-medium">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {['all', ...STATUS_KEYS].map(k => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors
                ${filter === k ? 'bg-[#D2006E] text-white border-[#D2006E]' : 'bg-white text-gray-600 border-pink-100 hover:border-[#D2006E]'}`}>
              {k === 'all' ? 'Todos' : ORDER_STATUS[k].label} <span className="opacity-70">({counts[k] || 0})</span>
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por código, nombre o teléfono"
            aria-label="Buscar pedidos" className="w-full pl-8 pr-3 py-2 border border-pink-200 rounded-full text-sm bg-white focus:outline-none focus:border-[#D2006E]"/>
        </div>
      </div>

      {/* Lista */}
      {error ? (
        <div role="alert" className="bg-white border border-red-100 rounded-2xl p-6 flex gap-4">
          <AlertCircle size={22} className="text-red-400 flex-shrink-0"/>
          <div className="text-sm text-gray-600 space-y-2">
            <p className="font-bold text-gray-900">No se pudieron leer los pedidos</p>
            {error === 'permission-denied'
              ? <p>Firebase no le da permiso al panel para leer la colección <code className="bg-pink-50 px-1 rounded">orders</code>. Hay que ajustar las reglas de seguridad en la consola de Firebase (ver README, sección "Pedidos").</p>
              : <p>Revisa tu conexión a internet y recarga la página.</p>}
          </div>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-16" aria-busy="true">
          <svg className="animate-spin w-7 h-7 text-[#D2006E]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white border border-dashed border-pink-200 rounded-2xl py-14 px-6 text-center">
          <ShoppingBag size={32} className="mx-auto text-pink-200 mb-3"/>
          <p className="text-sm font-semibold text-gray-700">{orders.length === 0 ? 'Todavía no hay pedidos' : 'No hay pedidos con ese filtro'}</p>
          <p className="text-xs text-gray-500 mt-1">{orders.length === 0 ? 'Aparecerán aquí cuando una clienta envíe su pedido desde la tienda.' : 'Prueba con otro estado o búsqueda.'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(o => <OrderCard key={o.id} order={o} onToast={onToast}/>)}
        </div>
      )}
    </div>
  );
}
