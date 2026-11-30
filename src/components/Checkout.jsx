import React, { useState } from 'react';
import {
  ChevronLeft, ChevronDown, Truck, Store, MessageCircle, CheckCircle2, ShoppingCart,
  Check, AlertCircle, ShieldCheck, Lock, Pencil,
} from 'lucide-react';
import { WHATSAPP_NUMBER } from '../lib/data';
import { useCart, openCart, clearCart, unitPrice } from '../lib/cart';
import { newOrderCode, saveOrder } from '../lib/firebase';

const money = n => `$${(Number(n) || 0).toFixed(2)}`;

// ── Campo de formulario ────────────────────────────────────
function Field({ label, name, type = 'text', placeholder, value, onChange, required, hint, error, autoComplete, inputMode, className = '' }) {
  const id = `f-${name}`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}{required ? <span className="text-[#D2006E] ml-0.5" aria-hidden="true">*</span> : <span className="text-gray-400 font-normal ml-1">(opcional)</span>}
      </label>
      <input
        id={id} type={type} name={name} value={value} onChange={onChange}
        placeholder={placeholder} required={required} autoComplete={autoComplete} inputMode={inputMode}
        aria-invalid={!!error} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
        className={`w-full h-12 rounded-xl border bg-white px-4 text-[15px] text-gray-900 placeholder-gray-400 transition-all duration-200
          focus:outline-none focus:ring-4
          ${error ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : 'border-gray-200 hover:border-gray-300 focus:border-[#D2006E] focus:ring-[#D2006E]/10'}`}
      />
      {error
        ? <p id={`${id}-err`} className="text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12}/>{error}</p>
        : hint && <p id={`${id}-hint`} className="text-xs text-gray-400">{hint}</p>}
    </div>
  );
}

// ── Tarjeta de sección numerada ────────────────────────────
function Step({ n, title, subtitle, children, className = '' }) {
  return (
    <section className={`bg-white rounded-2xl border border-gray-100 shadow-[0_1px_3px_rgba(16,24,40,.04)] p-5 sm:p-7 ${className}`} aria-labelledby={`paso-${n}`}>
      <header className="flex items-start gap-3 mb-6">
        <span className="w-7 h-7 rounded-full bg-[#0C0210] text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{n}</span>
        <div>
          <h2 id={`paso-${n}`} className="text-lg font-semibold text-gray-900 leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

// ── Línea de producto del resumen ──────────────────────────
function SummaryItem({ item }) {
  const price = unitPrice(item);
  const onSale = price < Number(item.price);
  return (
    <li className="flex gap-3.5 items-center">
      <div className="relative flex-shrink-0">
        <div className="w-16 h-16 rounded-xl overflow-hidden border border-gray-100 bg-[#FDF4F8]">
          {item.image && <img src={item.image} alt={`${item.brand ? item.brand + ' – ' : ''}${item.name}`} className="w-full h-full object-cover" loading="lazy"/>}
        </div>
        <span className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1 rounded-full bg-gray-900 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-white">{item.quantity}</span>
      </div>
      <div className="flex-1 min-w-0">
        {item.brand && <p className="text-[11px] font-semibold text-[#D2006E] tracking-wide uppercase">{item.brand}</p>}
        <p className="text-sm text-gray-800 leading-snug line-clamp-2">{item.name}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-semibold text-gray-900">{money(price * item.quantity)}</p>
        {onSale && <p className="text-xs text-gray-400 line-through">{money(Number(item.price) * item.quantity)}</p>}
      </div>
    </li>
  );
}

// [texto completo, texto corto para celular]
const STEPS = [['Carrito', 'Carrito'], ['Tus datos', 'Datos'], ['Confirmación por WhatsApp', 'WhatsApp']];

// ── Encabezado común ─────────────────────────────────────
function Header({ step = 1 }) {
  return (
  <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100">
    <div className="max-w-6xl mx-auto gutter h-16 grid grid-cols-[1fr_auto_1fr] items-center">
      <a href="/products/" className="justify-self-start flex items-center gap-1 py-2 text-sm text-gray-500 hover:text-[#D2006E] transition-colors">
        <ChevronLeft size={16}/> <span className="hidden sm:inline">Seguir comprando</span><span className="sm:hidden">Volver</span>
      </a>
      <a href="/" aria-label="GLAM Cosmetic, ir al inicio"><img src="/glam-negro.svg" alt="GLAM Cosmetic" width="96" height="28" className="h-7 w-auto"/></a>
      <p className="justify-self-end hidden sm:flex items-center gap-1.5 text-xs text-gray-500"><Lock size={13}/> Sin pagos en línea</p>
    </div>
    {/* Pasos */}
    <nav aria-label="Pasos del pedido" className="border-t border-gray-50">
      <ol className="max-w-6xl mx-auto gutter h-11 flex items-center gap-2 sm:gap-3 text-xs overflow-x-auto [scrollbar-width:none]">
        {STEPS.map((s, i) => {
          const state = i < step ? 'done' : i === step ? 'current' : 'next';
          return (
            <li key={s[0]} className="flex items-center gap-2 shrink-0" aria-current={state === 'current' ? 'step' : undefined}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold
                ${state === 'done' ? 'bg-[#D2006E] text-white' : state === 'current' ? 'bg-[#0C0210] text-white' : 'bg-gray-100 text-gray-400'}`}>
                {state === 'done' ? <Check size={11} strokeWidth={3}/> : i + 1}
              </span>
              <span className={state === 'next' ? 'text-gray-400' : 'text-gray-800 font-medium'}>
                <span className="hidden sm:inline">{s[0]}</span><span className="sm:hidden">{s[1]}</span>
              </span>
              {i < STEPS.length - 1 && <span className="w-6 sm:w-10 h-px bg-gray-200 ml-1" aria-hidden="true"/>}
            </li>
          );
        })}
      </ol>
    </nav>
  </header>
);
}

// ── Resumen (se usa en escritorio y en el desplegable del celular) ──
function Totals({ listTotal, savings, cartTotal }) {
  return (
  <dl className="space-y-2.5 text-sm">
    <div className="flex justify-between"><dt className="text-gray-500">Subtotal</dt><dd className="text-gray-900">{money(listTotal)}</dd></div>
    {savings > 0 && <div className="flex justify-between"><dt className="text-gray-500">Descuentos</dt><dd className="text-emerald-600 font-medium">−{money(savings)}</dd></div>}
    <div className="flex justify-between"><dt className="text-gray-500">Envío</dt><dd className="text-gray-500">A coordinar por WhatsApp</dd></div>
    <div className="flex justify-between items-baseline pt-3 mt-1 border-t border-gray-100">
      <dt className="font-semibold text-gray-900">Total</dt>
      <dd><span className="text-2xl font-bold text-gray-900">{money(cartTotal)}</span><span className="text-xs text-gray-400 ml-1">USD</span></dd>
    </div>
  </dl>
);
}

function SubmitButton({ className = '' }) {
  return (
  <button type="submit" form="checkout-form"
    className={`w-full h-14 bg-[#25D366] text-white text-[15px] font-semibold rounded-xl hover:bg-[#1ebe5d] active:scale-[.99] transition-all shadow-lg shadow-[#25D366]/25 flex items-center justify-center gap-2.5 ${className}`}>
    <MessageCircle size={19}/> Enviar pedido por WhatsApp
  </button>
);
}

function Trust() {
  return (
  <ul className="space-y-2 text-xs text-gray-500">
    <li className="flex items-start gap-2"><ShieldCheck size={14} className="text-emerald-500 flex-shrink-0 mt-px"/>Aquí no se realiza ningún pago: confirmamos todo contigo por WhatsApp.</li>
    <li className="flex items-start gap-2"><Lock size={14} className="text-gray-400 flex-shrink-0 mt-px"/>Tus datos solo se usan para preparar y entregar tu pedido.</li>
  </ul>
);
}

export default function Checkout() {
  const { cart, cartCount, cartTotal, ready } = useCart();

  const [form, setForm] = useState({
    nombre: '', apellido: '', email: '', telefono: '',
    direccion: '', ciudad: '', estado: '', notas: '',
    metodo: 'shipping',
  });
  const [errors,      setErrors]      = useState({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [done,        setDone]        = useState(null); // { code, waUrl }

  const listTotal = cart.reduce((s, i) => s + Number(i.price) * i.quantity, 0);
  const savings   = Math.max(0, listTotal - cartTotal);

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors(er => ({ ...er, [e.target.name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.nombre.trim())   errs.nombre   = 'Escribe tu nombre';
    if (!form.apellido.trim()) errs.apellido = 'Escribe tu apellido';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Revisa el formato del email';
    if (form.metodo === 'shipping') {
      if (!form.direccion.trim()) errs.direccion = 'Necesitamos la dirección para el envío';
      if (!form.ciudad.trim())    errs.ciudad    = 'Indica la ciudad';
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      // Llevar a la clienta al primer campo con error
      const first = document.getElementById(`f-${Object.keys(errs)[0]}`);
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const items  = cart.map(i => `  • ${i.quantity}x ${i.name} → $${(unitPrice(i) * i.quantity).toFixed(2)}`).join('\n');
    const metodo = form.metodo === 'shipping' ? '🚚 Envío a domicilio' : '🏪 Retiro en tienda';

    const code = newOrderCode();
    let msg = `*¡Hola! Quiero hacer un pedido en GLAM Cosmetic* 💄✨\n`;
    msg += `*🧾 Pedido:* ${code}\n\n`;
    msg += `*👤 Clienta:*\n  ${form.nombre} ${form.apellido}\n`;
    if (form.email)    msg += `  ${form.email}\n`;
    if (form.telefono) msg += `  ${form.telefono}\n`;
    msg += `\n*📦 Entrega:* ${metodo}\n`;
    if (form.metodo === 'shipping') {
      msg += `  ${form.direccion}, ${form.ciudad}`;
      if (form.estado) msg += `, ${form.estado}`; // provincia
      msg += '\n';
    }
    if (form.notas) msg += `\n*📝 Notas:* ${form.notas}\n`;
    msg += `\n*🛍️ Mi pedido (${cartCount} artículos):*\n${items}\n`;
    msg += `\n*💰 Total: $${cartTotal.toFixed(2)} USD*\n\n¡Espero la confirmación! 🌸`;

    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    // 1) WhatsApp se abre en el mismo clic (si no, el navegador lo bloquea)
    window.open(waUrl, '_blank');
    // 2) El pedido se guarda en el historial del Admin sin hacer esperar a la clienta
    saveOrder({ code, form, cart, total: cartTotal, unitPrice })
      .catch(err => console.warn('No se pudo guardar el pedido en el historial:', err?.code || err));
    setDone({ code, waUrl, nombre: form.nombre.trim() });
    clearCart(); // el pedido ya se envió: el carrito queda vacío
    window.scrollTo({ top: 0 });
  };


  // ── PEDIDO ENVIADO ───────────────────────────────────────
  if (done) {
    return (
      <div className="min-h-[100svh] bg-[#FAF7F9]">
        <Header step={3}/>
        <main id="contenido" className="gutter py-[clamp(2.5rem,8svh,5rem)]">
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-7 sm:p-10 text-center glam-pop">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={34} className="text-emerald-500"/>
            </div>
            <h1 className="glam-title text-3xl font-bold text-gray-900 mb-2">¡Gracias{done.nombre ? `, ${done.nombre}` : ''}!</h1>
            <p className="text-gray-500 mb-6">Tu pedido está listo en WhatsApp.</p>
            <div className="inline-flex flex-col items-center bg-[#FDF4F8] border border-pink-100 rounded-2xl px-6 py-3 mb-8">
              <span className="text-xs text-gray-500">Número de pedido</span>
              <strong className="font-mono text-lg tracking-widest text-[#D2006E]">{done.code}</strong>
            </div>

            <ol className="text-left space-y-4 mb-8">
              {[
                ['Envía el mensaje', 'Si WhatsApp se abrió, solo presiona enviar. Si no se abrió, usa el botón de abajo.'],
                ['Te confirmamos', 'Revisamos disponibilidad y te respondemos por WhatsApp.'],
                ['Coordinamos la entrega', 'Acordamos el envío o el retiro en tienda contigo.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#0C0210] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                  <span><strong className="block text-sm text-gray-900">{t}</strong><span className="text-sm text-gray-500">{d}</span></span>
                </li>
              ))}
            </ol>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href={done.waUrl} target="_blank" rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#25D366] text-white text-sm font-semibold px-6 py-3.5 rounded-xl hover:bg-[#1ebe5d] transition-colors">
                <MessageCircle size={17}/> Abrir WhatsApp de nuevo
              </a>
              <a href="/products/" className="inline-flex items-center justify-center gap-2 border border-gray-200 text-gray-700 text-sm font-semibold px-6 py-3.5 rounded-xl hover:border-[#D2006E] hover:text-[#D2006E] transition-colors">
                Seguir comprando
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!ready) {
    return <div className="min-h-[100svh] flex items-center justify-center" aria-busy="true">
      <svg className="animate-spin w-7 h-7 text-[#D2006E]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
      </svg>
    </div>;
  }

  // ── CARRITO VACÍO ────────────────────────────────────────
  if (cart.length === 0) {
    return (
      <div className="min-h-[100svh] bg-[#FAF7F9]">
        <Header step={0}/>
        <main id="contenido" className="gutter py-[clamp(3rem,10svh,6rem)]">
          <div className="max-w-md mx-auto text-center glam-reveal">
            <div className="w-20 h-20 rounded-full bg-white border border-pink-100 flex items-center justify-center mx-auto mb-6">
              <ShoppingCart size={32} className="text-[#D2006E]" strokeWidth={1.5}/>
            </div>
            <h1 className="glam-title font-bold text-gray-900 mb-3 text-3xl">Tu carrito está vacío</h1>
            <p className="text-gray-500 leading-relaxed mb-8">Agrega tus productos favoritos y vuelve aquí para enviar tu pedido por WhatsApp.</p>
            <a href="/products/" className="inline-flex items-center gap-2 bg-[#D2006E] text-white text-sm font-semibold px-8 py-3.5 rounded-xl hover:bg-[#E5108A] transition-colors">
              Ver productos
            </a>
          </div>
        </main>
      </div>
    );
  }




  return (
    <div className="min-h-[100svh] bg-[#FAF7F9] pb-28 lg:pb-0">
      <Header step={1}/>

      {/* Resumen desplegable (celular y tablet) */}
      <div className="lg:hidden bg-white border-b border-gray-100">
        <button onClick={() => setSummaryOpen(o => !o)} aria-expanded={summaryOpen}
          className="w-full gutter py-4 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-medium text-[#D2006E]">
            <ShoppingCart size={16} strokeWidth={1.7}/> {summaryOpen ? 'Ocultar' : 'Ver'} resumen ({cartCount})
            <ChevronDown size={15} className={`transition-transform ${summaryOpen ? 'rotate-180' : ''}`}/>
          </span>
          <span className="text-base font-bold text-gray-900">{money(cartTotal)}</span>
        </button>
        {summaryOpen && (
          <div className="gutter pb-5 space-y-5 glam-fade">
            <ul className="space-y-4 pt-1">{cart.map(item => <SummaryItem key={item.id} item={item}/>)}</ul>
            <Totals listTotal={listTotal} savings={savings} cartTotal={cartTotal}/>
          </div>
        )}
      </div>

      <main id="contenido" className="max-w-6xl mx-auto gutter py-[clamp(1.5rem,5svh,3rem)] grid lg:grid-cols-[minmax(0,1fr)_400px] gap-6 lg:gap-10 items-start">
        <div>
          <h1 className="glam-title text-[clamp(1.75rem,2vw+1rem,2.25rem)] font-bold text-gray-900 mb-1">Finalizar pedido</h1>
          <p className="text-sm text-gray-500 mb-6">Completa tus datos y te enviamos el pedido listo a WhatsApp.</p>

          <form id="checkout-form" onSubmit={handleSubmit} noValidate className="space-y-5">
            <Step n={1} title="Tus datos" subtitle="Para saber a quién le preparamos el pedido.">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Nombre"   name="nombre"   placeholder="María"    value={form.nombre}   onChange={handleChange} required error={errors.nombre}   autoComplete="given-name"/>
                <Field label="Apellido" name="apellido" placeholder="González" value={form.apellido} onChange={handleChange} required error={errors.apellido} autoComplete="family-name"/>
                <Field label="Teléfono / WhatsApp" name="telefono" type="tel" inputMode="tel" placeholder="11 2345-6789" value={form.telefono} onChange={handleChange}
                  hint="Te escribimos aquí para confirmar." autoComplete="tel"/>
                <Field label="Email" name="email" type="email" inputMode="email" placeholder="tu@email.com" value={form.email} onChange={handleChange}
                  error={errors.email} autoComplete="email"/>
              </div>
            </Step>

            <Step n={2} title="Entrega" subtitle="Elige cómo quieres recibir tu pedido.">
              <div role="radiogroup" aria-label="Forma de entrega" className="grid sm:grid-cols-2 gap-3">
                {[
                  { value: 'shipping', Icon: Truck, label: 'Envío a domicilio', sub: 'Coordinamos el envío por WhatsApp' },
                  { value: 'pickup',   Icon: Store, label: 'Retiro en tienda',  sub: 'Te pasamos la dirección por WhatsApp' },
                ].map(({ value, Icon, label, sub }) => {
                  const on = form.metodo === value;
                  return (
                    <label key={value}
                      className={`relative flex gap-3 p-4 rounded-xl border cursor-pointer transition-all
                        ${on ? 'border-[#D2006E] bg-[#FDF4F8] ring-4 ring-[#D2006E]/10' : 'border-gray-200 hover:border-gray-300 bg-white'}`}>
                      <input type="radio" name="metodo" value={value} checked={on} onChange={handleChange} className="sr-only"/>
                      <span className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${on ? 'bg-[#D2006E] text-white' : 'bg-gray-100 text-gray-500'}`}><Icon size={19}/></span>
                      <span className="min-w-0 pr-5">
                        <span className="block text-sm font-semibold text-gray-900">{label}</span>
                        <span className="block text-xs text-gray-500 mt-0.5">{sub}</span>
                      </span>
                      {on && <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#D2006E] text-white flex items-center justify-center"><Check size={12} strokeWidth={3}/></span>}
                    </label>
                  );
                })}
              </div>

              {form.metodo === 'shipping' && (
                <div className="mt-6 pt-6 border-t border-gray-100 grid sm:grid-cols-2 gap-4 glam-fade">
                  <Field className="sm:col-span-2" label="Dirección" name="direccion" placeholder="Av. Principal, casa o apto., punto de referencia"
                    value={form.direccion} onChange={handleChange} required error={errors.direccion} autoComplete="street-address"/>
                  <Field label="Ciudad" name="ciudad" placeholder="CABA" value={form.ciudad} onChange={handleChange} required error={errors.ciudad} autoComplete="address-level2"/>
                  <Field label="Provincia" name="estado" placeholder="Buenos Aires" value={form.estado} onChange={handleChange} autoComplete="address-level1"/>
                </div>
              )}
            </Step>

            <Step n={3} title="Notas" subtitle="¿Algo que debamos saber? Tono, horario, referencias…">
              <label htmlFor="f-notas" className="sr-only">Notas del pedido (opcional)</label>
              <textarea id="f-notas" name="notas" value={form.notas} onChange={handleChange} rows={3} maxLength={500}
                placeholder="Escribe aquí (opcional)"
                className="w-full rounded-xl border border-gray-200 hover:border-gray-300 bg-white px-4 py-3 text-[15px] text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#D2006E] focus:ring-4 focus:ring-[#D2006E]/10 transition-all resize-y"/>
            </Step>
          </form>
        </div>

        {/* Resumen (escritorio) */}
        <aside className="hidden lg:block sticky top-[8.5rem]">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_30px_-12px_rgba(16,24,40,.12)] overflow-hidden">
            <div className="px-6 pt-6 pb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Tu pedido <span className="text-gray-400 font-normal text-sm">({cartCount})</span></h2>
              <button type="button" onClick={openCart} className="inline-flex items-center gap-1 text-xs font-medium text-[#D2006E] hover:underline"><Pencil size={12}/> Editar</button>
            </div>
            <ul className="px-6 pb-5 pt-2 space-y-4 max-h-[min(22rem,40svh)] overflow-y-auto">
              {cart.map(item => <SummaryItem key={item.id} item={item}/>)}
            </ul>
            <div className="px-6 py-5 bg-gray-50/70 border-t border-gray-100 space-y-5">
              <Totals listTotal={listTotal} savings={savings} cartTotal={cartTotal}/>
              <SubmitButton/>
              <Trust/>
            </div>
          </div>
        </aside>

        {/* Garantías (celular, debajo del formulario) */}
        <div className="lg:hidden"><Trust/></div>
      </main>

      {/* Barra fija inferior (celular y tablet) */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100"
        style={{ paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
        <div className="gutter pt-3 flex items-center gap-4">
          <div className="flex-shrink-0">
            <p className="text-[11px] text-gray-500 leading-none">Total</p>
            <p className="text-lg font-bold text-gray-900 leading-tight">{money(cartTotal)}</p>
          </div>
          <SubmitButton className="h-12 text-sm"/>
        </div>
      </div>
    </div>
  );
}
