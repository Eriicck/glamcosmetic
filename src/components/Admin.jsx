/**
 * Panel de administración de GLAM Cosmetic
 * ─────────────────────────────────────────
 * Estructura (cada sección en su archivo, dentro de ./admin):
 *   Dashboard   → resumen del día, últimos pedidos, stock, importar CSV
 *   Orders      → historial de pedidos (estados, WhatsApp, CSV)
 *   Products    → catálogo (tabla/tarjetas + editor lateral)
 *   Categories  → categorías de la portada
 *   Appearance  → portada, cierre, editorial, reels y datos generales
 * Productos y pedidos se guardan en Firebase al instante.
 * Categorías y Apariencia se guardan con el botón "Guardar".
 */
import React, { useCallback, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Home, ShoppingBag, Package, Grid, Palette, LogOut, ExternalLink, RotateCcw, Save, AlertCircle,
} from 'lucide-react';
import { subscribeProducts, subscribeOrders, saveConfigToFirebase, createProduct } from '../lib/firebase';
import { getAppAuth } from '../lib/auth';
import { LS_KEY, DEFAULT_CONFIG, getAdminConfig, saveConfig } from '../lib/siteConfig';
import { Toast, Spinner } from './admin/ui';
import Dashboard from './admin/Dashboard';
import OrdersSection from './admin/Orders';
import ProductsSection from './admin/Products';
import CategoriesSection from './admin/Categories';
import AppearanceSection from './admin/Appearance';

const NAV = [
  { id: 'dashboard',  label: 'Inicio',     icon: Home },
  { id: 'orders',     label: 'Pedidos',    icon: ShoppingBag },
  { id: 'products',   label: 'Productos',  icon: Package },
  { id: 'categories', label: 'Categorías', icon: Grid },
  { id: 'appearance', label: 'Apariencia', icon: Palette },
];

// Lectura simple de CSV (soporta comas dentro de comillas)
function parseCSV(text) {
  const rows = [];
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) continue;
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === ',' && !q) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur); rows.push(cells.map(c => c.trim()));
  }
  return rows;
}

function NavButton({ item, mobile, section, go, pendingOrders }) {
  const Icon = item.icon, on = section === item.id;
  const badge = item.id === 'orders' && pendingOrders > 0 ? pendingOrders : 0;
  return mobile ? (
    <button onClick={() => go(item.id)} aria-current={on ? 'page' : undefined}
      className={`flex-1 flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-medium ${on ? 'text-[#D2006E]' : 'text-gray-500'}`}>
      <span className="relative"><Icon size={20} strokeWidth={on ? 2.2 : 1.8}/>
        {badge > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#D2006E] text-white text-[10px] font-bold flex items-center justify-center">{badge}</span>}
      </span>{item.label}
    </button>
  ) : (
    <button onClick={() => go(item.id)} aria-current={on ? 'page' : undefined}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${on ? 'bg-[#FDF4F8] text-[#D2006E]' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>
      <Icon size={18} strokeWidth={on ? 2.2 : 1.8}/>{item.label}
      {badge > 0 && <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-[#D2006E] text-white text-[11px] font-bold flex items-center justify-center">{badge}</span>}
    </button>
  );
}

export default function Admin() {
  const [section,      setSection]      = useState(() => (typeof location !== 'undefined' && location.hash.slice(1)) || 'dashboard');
  const [productFilter, setProductFilter] = useState('all');
  const [config,       setConfig]       = useState(() => getAdminConfig());
  const [dirty,        setDirty]        = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [products,     setProducts]     = useState([]);
  const [loadingProds, setLoadingProds] = useState(true);
  const [orders,       setOrders]       = useState([]);
  const [loadingOrders,setLoadingOrders]= useState(true);
  const [ordersError,  setOrdersError]  = useState('');
  const [toast,        setToast]        = useState(null);
  const [newProductKey, setNewProductKey] = useState(0);

  const pendingOrders = orders.filter(o => (o.status || 'pending') === 'pending').length;

  // ── Datos en tiempo real ──────────────────────────────────
  useEffect(() => subscribeProducts(
    data => { setProducts(data.map(p => ({ ...p, firebaseId: p.id }))); setLoadingProds(false); },
    () => setLoadingProds(false)
  ), []);
  useEffect(() => subscribeOrders(
    data => { setOrders(data); setLoadingOrders(false); setOrdersError(''); },
    err  => { setOrdersError(err?.code || 'error'); setLoadingOrders(false); }
  ), []);

  // Recordar la sección en la dirección (#pedidos…) y avisar si se cierra con cambios sin guardar
  useEffect(() => { history.replaceState(null, '', `#${section}`); window.scrollTo({ top: 0 }); }, [section]);
  useEffect(() => {
    if (!dirty) return;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const showToast = useCallback((msg, type = 'ok') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 3500);
  }, []);

  const go = (id, filter) => { setSection(id); if (filter) setProductFilter(filter); };

  // ── Configuración (categorías + apariencia) ───────────────
  const handleChange = useCallback(cfg => { setConfig(cfg); setDirty(true); }, []);
  const handleSave = async () => {
    const { products: _omit, ...clean } = config;
    setSaving(true);
    saveConfig(clean);
    try { await saveConfigToFirebase(clean); setDirty(false); showToast('Cambios publicados en la tienda'); }
    catch { showToast('No se pudo guardar en la nube. Revisa tu conexión.', 'error'); }
    finally { setSaving(false); }
  };
  const handleDiscard = () => {
    if (!window.confirm('¿Descartar los cambios sin guardar?')) return;
    setConfig(getAdminConfig()); setDirty(false);
  };
  const handleReset = () => {
    if (!window.confirm('¿Volver la portada a los valores por defecto? Tendrás que tocar Guardar para publicarlo.')) return;
    localStorage.removeItem(LS_KEY); setConfig(DEFAULT_CONFIG); setDirty(true);
  };

  // ── Importar CSV ──────────────────────────────────────────
  const handleCSVImport = async e => {
    const file = e.target.files[0]; if (!file) return;
    const [head, ...rows] = parseCSV(await file.text());
    const h = (head || []).map(x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
    const col = (r, ...names) => { for (const n of names) { const i = h.indexOf(n); if (i > -1 && r[i]) return r[i]; } return ''; };
    const existing = new Set(products.map(p => (p.name || '').trim().toLowerCase()));
    let count = 0, skipped = 0;
    for (const r of rows) {
      const name = col(r, 'nombre', 'name');
      if (!name || existing.has(name.toLowerCase())) { skipped++; continue; }
      const images = [col(r, 'image', 'imagen'), col(r, 'image2', 'imagen2'), col(r, 'image3', 'imagen3')].filter(Boolean);
      try {
        await createProduct({
          name, brand: col(r, 'marca', 'brand'), category: col(r, 'categoria', 'category').toLowerCase(),
          description: col(r, 'descripcion', 'description'), price: parseFloat(col(r, 'usd', 'precio', 'price')) || 0,
          image: images[0] || '', images, stock: true, visible: true, inOffer: false, offerPrice: null,
          hasTon: false, tonValue: '', lowStock: false,
        });
        existing.add(name.toLowerCase()); count++;
      } catch (err) { console.error('CSV:', err); skipped++; }
    }
    e.target.value = '';
    showToast(`${count} producto${count === 1 ? '' : 's'} importado${count === 1 ? '' : 's'}${skipped ? ` · ${skipped} salteado${skipped === 1 ? '' : 's'}` : ''}`);
  };

  const handleLogout = async () => {
    if (dirty && !window.confirm('Tienes cambios sin guardar. ¿Salir igual?')) return;
    await signOut(getAppAuth());
    window.location.replace('/admin/login/');
  };

  const categoriesList = (config.categories || []).map(c => c.label);

  return (
    <div className="min-h-[100svh] bg-[#FAF7F9] text-gray-900">
      {/* ── Menú lateral (escritorio) ── */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-100 flex-col">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-gray-100">
          <img src="/glam-negro.svg" alt="GLAM" className="h-6 w-auto"/>
          <span className="text-[11px] font-semibold text-[#D2006E] bg-pink-50 px-2 py-0.5 rounded-md">Admin</span>
        </div>
        <nav aria-label="Secciones del panel" className="flex-1 p-3 space-y-1">
          {NAV.map(item => <NavButton key={item.id} item={item} section={section} go={go} pendingOrders={pendingOrders}/>)}
        </nav>
        <div className="p-3 border-t border-gray-100 space-y-1">
          <a href="/" target="_blank" rel="noreferrer" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-gray-50"><ExternalLink size={17}/> Ver tienda</a>
          <button onClick={handleReset} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-gray-50"><RotateCcw size={17}/> Restaurar portada</button>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-red-50 hover:text-red-600"><LogOut size={17}/> Cerrar sesión</button>
        </div>
      </aside>

      {/* ── Barra superior (celular y tablet) ── */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 flex items-center justify-between" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center gap-2">
          <img src="/glam-negro.svg" alt="GLAM" className="h-5 w-auto"/>
          <span className="text-[11px] font-semibold text-[#D2006E] bg-pink-50 px-2 py-0.5 rounded-md">Admin</span>
        </div>
        <div className="flex items-center gap-1">
          <a href="/" target="_blank" rel="noreferrer" aria-label="Ver tienda" className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100"><ExternalLink size={18}/></a>
          <button onClick={handleLogout} aria-label="Cerrar sesión" className="w-10 h-10 flex items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100"><LogOut size={18}/></button>
        </div>
      </header>

      {/* ── Contenido ── */}
      <main className="lg:pl-64 pb-28 lg:pb-12">
        {/* Aviso de cambios sin guardar */}
        {dirty && (
          <div className="sticky top-14 lg:top-0 z-30 bg-gray-900 text-white glam-fade">
            <div className="max-w-6xl mx-auto px-4 md:px-8 py-2.5 flex items-center gap-3">
              <AlertCircle size={16} className="text-amber-300 flex-shrink-0"/>
              <p className="text-sm flex-1">Tienes cambios sin guardar en la portada o las categorías.</p>
              <button onClick={handleDiscard} className="text-sm px-3 py-1.5 rounded-lg hover:bg-white/10">Descartar</button>
              <button onClick={handleSave} disabled={saving} className="text-sm px-4 py-1.5 rounded-lg bg-[#D2006E] hover:bg-[#E5108A] font-semibold flex items-center gap-1.5 disabled:opacity-60">
                {saving ? <Spinner className="w-4 h-4 text-white"/> : <Save size={14}/>} Guardar
              </button>
            </div>
          </div>
        )}

        <div key={section} className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10 glam-fade">
          {section === 'dashboard'  && <Dashboard products={products} orders={orders} ordersError={ordersError} onNavigate={go} onCSVImport={handleCSVImport}
                                         onNewProduct={() => { setNewProductKey(k => k + 1); go('products', 'new'); }}/>}
          {section === 'orders'     && <OrdersSection orders={orders} loading={loadingOrders} error={ordersError} onToast={showToast}/>}
          {section === 'products'   && <ProductsSection key={newProductKey} products={products} loading={loadingProds} categories={categoriesList} onToast={showToast} initialFilter={productFilter}/>}
          {section === 'categories' && <CategoriesSection config={config} onChange={handleChange}/>}
          {section === 'appearance' && <AppearanceSection config={config} onChange={handleChange}/>}
        </div>
      </main>

      {/* ── Barra inferior (celular y tablet) ── */}
      <nav aria-label="Secciones del panel" className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100 flex"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.map(item => <NavButton key={item.id} item={item} mobile section={section} go={go} pendingOrders={pendingOrders}/>)}
      </nav>

      {toast && <Toast message={toast.msg} type={toast.type}/>}
    </div>
  );
}
