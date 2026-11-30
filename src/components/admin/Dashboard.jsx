import React, { useMemo } from 'react';
import {
  ShoppingBag, DollarSign, Package, AlertTriangle, Plus, Palette, ExternalLink, ChevronRight, FileSpreadsheet, Download, Upload,
} from 'lucide-react';
import { S } from './styles';
import { PageHeader } from './ui';

const money = n => `$${(Number(n) || 0).toFixed(2)}`;
const toDate = ts => ts?.toDate ? ts.toDate() : (ts?.seconds ? new Date(ts.seconds * 1000) : null);
const STATUS = { pending: ['Pendiente', 'bg-amber-50 text-amber-700'], confirmed: ['Confirmado', 'bg-sky-50 text-sky-700'], shipped: ['Enviado', 'bg-violet-50 text-violet-700'], delivered: ['Entregado', 'bg-emerald-50 text-emerald-700'], cancelled: ['Cancelado', 'bg-gray-100 text-gray-500'] };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

function Kpi({ icon: Icon, label, value, hint, tone, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`${S.card} text-left ${onClick ? 'hover:border-gray-200 hover:shadow-md transition-all' : ''}`}>
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${tone}`}><Icon size={19}/></span>
      <p className="text-2xl font-bold text-gray-900 leading-none">{value}</p>
      <p className="text-sm text-gray-500 mt-1.5">{label}</p>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </Tag>
  );
}

export default function Dashboard({ products, orders, ordersError, onNavigate, onCSVImport, onNewProduct }) {
  const now = new Date();
  const pending = orders.filter(o => (o.status || 'pending') === 'pending').length;
  const monthSales = orders.filter(o => {
    const d = toDate(o.createdAt);
    return o.status !== 'cancelled' && d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((s, o) => s + (Number(o.total) || 0), 0);
  const visible = products.filter(p => p.visible !== false).length;
  const attention = useMemo(() => products.filter(p => p.stock === false || p.lowStock), [products]);
  const recent = orders.slice(0, 5);

  return (
    <div>
      <PageHeader title={`${greeting()} ✨`} subtitle="Así está tu tienda hoy."
        actions={<a href="/" target="_blank" rel="noreferrer" className={`${S.btn} ${S.btnGhost}`}><ExternalLink size={15}/> Ver tienda</a>}/>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        <Kpi icon={ShoppingBag} label="Pedidos pendientes" value={pending} tone="bg-amber-50 text-amber-600" onClick={() => onNavigate('orders')} hint={pending ? 'Toca para confirmarlos' : 'Todo al día'}/>
        <Kpi icon={DollarSign} label="Vendido este mes" value={money(monthSales)} tone="bg-emerald-50 text-emerald-600" onClick={() => onNavigate('orders')}/>
        <Kpi icon={Package} label="Productos visibles" value={`${visible}/${products.length}`} tone="bg-pink-50 text-[#D2006E]" onClick={() => onNavigate('products')}/>
        <Kpi icon={AlertTriangle} label="Sin stock o poco stock" value={attention.length} tone="bg-red-50 text-red-500" onClick={() => onNavigate('products', 'nostock')}/>
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4 md:gap-6">
        {/* Últimos pedidos */}
        <section className={S.card + ' !p-0 overflow-hidden'}>
          <header className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-900">Últimos pedidos</h2>
            <button onClick={() => onNavigate('orders')} className="text-sm text-[#D2006E] font-medium flex items-center gap-0.5 hover:underline">Ver todos <ChevronRight size={15}/></button>
          </header>
          {ordersError ? (
            <p className="px-5 py-8 text-sm text-gray-500">No se pudieron leer los pedidos. Revisa la sección Pedidos.</p>
          ) : recent.length === 0 ? (
            <p className="px-5 py-10 text-sm text-gray-500 text-center">Todavía no hay pedidos. Aparecerán aquí apenas una clienta envíe el primero.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {recent.map(o => {
                const [label, cls] = STATUS[o.status] || STATUS.pending;
                const d = toDate(o.createdAt);
                return (
                  <li key={o.id}>
                    <button onClick={() => onNavigate('orders')} className="w-full flex items-center gap-3 px-5 py-3.5 text-left hover:bg-gray-50/70">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-gray-900 truncate">{`${o.client?.nombre || ''} ${o.client?.apellido || ''}`.trim() || 'Sin nombre'}</span>
                        <span className="block text-xs text-gray-500">{o.code} · {d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' }) : 'Recién'}</span>
                      </span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${cls}`}>{label}</span>
                      <span className="text-sm font-semibold text-gray-900 w-20 text-right">{money(o.total)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-4 md:space-y-6">
          {/* Acciones rápidas */}
          <section className={S.card}>
            <h2 className="font-semibold text-gray-900 mb-3">Acciones rápidas</h2>
            <div className="grid gap-2">
              {[
                { icon: Plus, label: 'Agregar un producto', onClick: onNewProduct },
                { icon: Palette, label: 'Cambiar la portada', onClick: () => onNavigate('appearance') },
                { icon: ShoppingBag, label: 'Revisar pedidos', onClick: () => onNavigate('orders') },
              ].map(a => (
                <button key={a.label} onClick={a.onClick} className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-gray-100 hover:border-[#D2006E]/40 hover:bg-[#FDF4F8] text-sm font-medium text-gray-700 text-left transition-colors">
                  <span className="w-8 h-8 rounded-lg bg-[#FDF4F8] text-[#D2006E] flex items-center justify-center"><a.icon size={16}/></span>
                  {a.label}<ChevronRight size={15} className="ml-auto text-gray-300"/>
                </button>
              ))}
            </div>
          </section>

          {/* Atención stock */}
          {attention.length > 0 && (
            <section className={S.card}>
              <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-amber-500"/> Revisar stock</h2>
              <ul className="space-y-2.5">
                {attention.slice(0, 5).map(p => (
                  <li key={p.firebaseId} className="flex items-center gap-3 text-sm">
                    <span className="w-9 h-9 rounded-lg bg-[#FDF4F8] overflow-hidden flex-shrink-0">{p.image && <img src={p.image} alt="" className="w-full h-full object-cover" loading="lazy"/>}</span>
                    <span className="flex-1 min-w-0 truncate text-gray-700">{p.name}</span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${p.stock === false ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>{p.stock === false ? 'Sin stock' : 'Poco stock'}</span>
                  </li>
                ))}
              </ul>
              {attention.length > 5 && <button onClick={() => onNavigate('products', 'nostock')} className="mt-3 text-sm text-[#D2006E] font-medium hover:underline">Ver los {attention.length}</button>}
            </section>
          )}

          {/* Importar CSV */}
          <section className={S.card}>
            <h2 className="font-semibold text-gray-900 mb-1 flex items-center gap-2"><FileSpreadsheet size={16} className="text-[#D2006E]"/> Cargar muchos productos</h2>
            <p className="text-sm text-gray-500 mb-4">Desde una planilla de Excel guardada como CSV. Los productos con un nombre que ya existe se saltean.</p>
            <div className="flex flex-wrap gap-2">
              <a href="data:text/csv;charset=utf-8,nombre,marca,categoria,descripcion,usd,image,image2,image3%0ALabial%20mate%2006,ROMAND,labios,Labial%20de%20larga%20duraci%C3%B3n,12.50,https://...,,"
                download="plantilla_glam.csv" className={`${S.btn} ${S.btnGhost}`}><Download size={15}/> Plantilla</a>
              <label className={`${S.btn} ${S.btnPrimary} cursor-pointer`}>
                <Upload size={15}/> Subir CSV<input type="file" accept=".csv" onChange={onCSVImport} className="hidden"/>
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
