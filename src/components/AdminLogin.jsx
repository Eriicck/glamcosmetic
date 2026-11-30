import React, { useEffect, useState } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail } from 'firebase/auth';
import { Eye, EyeOff, AlertCircle, ArrowLeft, MailCheck } from 'lucide-react';
import { getAppAuth } from '../lib/auth';

const ERRORS = {
  'auth/invalid-credential':     'Email o contraseña incorrectos.',
  'auth/wrong-password':         'Email o contraseña incorrectos.',
  'auth/user-not-found':         'Email o contraseña incorrectos.',
  'auth/invalid-email':          'El email no tiene un formato válido.',
  'auth/too-many-requests':      'Demasiados intentos. Espera unos minutos e intenta de nuevo.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet e intenta de nuevo.',
  'auth/user-disabled':          'Esta cuenta está desactivada.',
  'auth/missing-email':          'Escribe tu email.',
};

export default function AdminLogin() {
  const auth      = getAppAuth();

  // Si ya hay sesión iniciada, ir directo al panel
  useEffect(() => onAuthStateChanged(auth, user => { if (user) window.location.replace('/admin/'); }), [auth]);

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [sending,  setSending]  = useState(false);

  // "Olvidé mi contraseña": Firebase envía un correo con un enlace para crear una nueva.
  // El mensaje es el mismo exista o no la cuenta (así nadie puede averiguar qué emails están registrados).
  const handleReset = async () => {
    setError(''); setResetMsg('');
    const mail = email.trim();
    if (!mail) { setError('Escribe tu email arriba y vuelve a tocar "¿Olvidaste tu contraseña?".'); document.getElementById('login-email')?.focus(); return; }
    setSending(true);
    try {
      await sendPasswordResetEmail(auth, mail);
    } catch (err) {
      if (['auth/invalid-email', 'auth/too-many-requests', 'auth/network-request-failed', 'auth/missing-email'].includes(err?.code)) {
        setError(ERRORS[err.code]); setSending(false); return;
      }
      // auth/user-not-found u otros: no se revela si la cuenta existe
    }
    setSending(false);
    setResetMsg(`Si ${mail} tiene una cuenta, te enviamos un correo para crear una nueva contraseña. Revisa también la carpeta de spam.`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setResetMsg('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      window.location.replace('/admin/');
    } catch (err) {
      setError(ERRORS[err?.code] || 'No pudimos iniciar sesión. Intenta de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] lg:h-[100dvh] lg:overflow-hidden" >
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes shimmer { 0%,100% { opacity:.3; } 50% { opacity:.9; } }
        @keyframes floatY { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }
        .anim-fade-up { animation: fadeUp .7s ease both; }
        .anim-delay-1 { animation-delay: .15s; }
        .anim-delay-2 { animation-delay: .30s; }
        .anim-delay-3 { animation-delay: .45s; }
        .glam-input {
          width: 100%;
          background: transparent;
          border: none;
          border-bottom: 1px solid rgba(255,255,255,0.15);
          color: white;
          font-size: 16px;
          padding: 10px 0;
          outline: none;
          transition: border-color .3s;
          letter-spacing: .02em;
        }
        .glam-input::placeholder { color: rgba(255,255,255,0.25); }
        .glam-input:focus { border-bottom-color: rgba(210,0,100,0.8); }
      `}</style>

      {/* Panel izquierdo — imagen decorativa */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#08020C]">
        <img
          src="/img/brochas-maquillaje.webp"
          alt="Brochas y productos de maquillaje GLAM Cosmetic"
          className="w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#08020C]/90 via-[#08020C]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08020C] via-transparent to-[#08020C]/30" />

        {/* Texto decorativo */}
        <div className="absolute bottom-14 left-14">
          <p className="text-[#D2006E]/80 text-[12px] md:text-[10px] tracking-[0.18em] md:tracking-[0.45em] uppercase mb-4">Panel de administración</p>
          <h2 className="text-white leading-none" style={{ fontFamily: "'Playfair Display', serif" }}>
            <span className="block font-bold" style={{fontSize:'clamp(3rem, 4vw + 1rem, 3.75rem)'}}>GLAM</span>
            <span className="block text-3xl font-normal italic text-[#D2006E] mt-1">Cosmetic</span>
          </h2>
          <p className="text-white/35 text-sm mt-5 max-w-xs leading-relaxed">
            Gestiona tu tienda, productos y pedidos desde un solo lugar.
          </p>
          <div className="mt-8 w-12 h-px bg-gradient-to-r from-[#D2006E] to-transparent" />
        </div>

        {/* Partículas */}
        {[...Array(5)].map((_, i) => (
          <div key={i}
            className="absolute rounded-full bg-[#D2006E]"
            style={{
              width: `${4 + (i % 3) * 3}px`, height: `${4 + (i % 3) * 3}px`,
              left: `${20 + i * 13}%`, top: `${15 + (i % 4) * 18}%`,
              animation: `shimmer ${2.5 + i * .4}s ease-in-out infinite, floatY ${3 + i * .6}s ease-in-out infinite`,
              animationDelay: `${i * .35}s`,
              filter: 'blur(0.5px)',
            }}
          />
        ))}
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex-1 bg-[#0C0210] flex items-center justify-center px-6 sm:px-8 py-10 sm:py-12 relative overflow-hidden min-h-[100svh] lg:min-h-0">

        {/* Fondo decorativo */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-[#D2006E]/5 blur-3xl" />
          <div className="absolute bottom-1/4 left-1/3 w-64 h-64 rounded-full bg-[#7B006E]/8 blur-3xl" />
        </div>

        <div className="w-full max-w-sm relative z-10">

          {/* Logo */}
          <div className="anim-fade-up text-center mb-10 sm:mb-14">
            <p className="text-[#D2006E]/70 text-[11px] md:text-[10px] tracking-[0.18em] md:tracking-[0.5em] uppercase mb-3">Panel Admin</p>
            <h1 className="text-white leading-none" style={{ fontFamily: "'Playfair Display', serif" }}>
              <span className="block text-4xl font-bold tracking-widest">GLAM</span>
              <span className="block text-xl italic font-normal text-[#D2006E]">Cosmetic</span>
            </h1>
            <div className="mt-4 flex items-center justify-center gap-2">
              <div className="h-px w-8 bg-[#D2006E]/40" />
              <div className="w-1 h-1 rounded-full bg-[#D2006E]/60" />
              <div className="h-px w-8 bg-[#D2006E]/40" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">

            {/* Email */}
            <div className="anim-fade-up anim-delay-1">
              <label htmlFor="login-email" className="text-[12px] md:text-[10px] font-semibold tracking-[0.18em] md:tracking-[0.3em] uppercase text-[#D2006E]/80 block mb-2">
                Email
              </label>
              <input
                id="login-email"
                type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="tu@email.com" required
                className="glam-input" autoComplete="email"
              />
            </div>

            {/* Contraseña */}
            <div className="anim-fade-up anim-delay-2">
              <label htmlFor="login-pass" className="text-[12px] md:text-[10px] font-semibold tracking-[0.18em] md:tracking-[0.3em] uppercase text-[#D2006E]/80 block mb-2">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  type={showPass ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••" required
                  className="glam-input pr-8" autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPass(s => !s)} aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-0 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60 transition-colors">
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <div className="mt-3 text-right">
                <button type="button" onClick={handleReset} disabled={sending}
                  className="text-xs text-white/55 hover:text-[#FF7AB8] underline-offset-4 hover:underline transition-colors disabled:opacity-50">
                  {sending ? 'Enviando correo…' : '¿Olvidaste tu contraseña?'}
                </button>
              </div>
            </div>

            {/* Confirmación de correo enviado */}
            {resetMsg && (
              <div role="status" className="flex items-start gap-2 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-4 py-3">
                <MailCheck size={15} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="text-emerald-300 text-xs leading-relaxed">{resetMsg}</p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div role="alert" className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
                <AlertCircle size={15} className="text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-xs leading-relaxed">{error}</p>
              </div>
            )}

            {/* Submit */}
            <div className="anim-fade-up anim-delay-3 pt-2">
              <button type="submit" disabled={loading}
                className="w-full bg-[#D2006E] text-white py-4 text-[12px] md:text-[11px] font-bold tracking-[0.18em] md:tracking-[0.3em] uppercase rounded-lg hover:bg-[#E5108A] transition-all duration-300 shadow-lg shadow-[#D2006E]/25 disabled:opacity-60 disabled:cursor-not-allowed">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Ingresando...
                  </span>
                ) : 'Ingresar al panel'}
              </button>
            </div>
          </form>

          <div className="mt-14 text-center space-y-3">
            <a href="/" className="inline-flex items-center gap-1.5 text-white/50 hover:text-[#D2006E] text-xs transition-colors">
              <ArrowLeft size={13}/> Volver a la tienda
            </a>
            <p className="text-white/30 text-[11px] tracking-widest uppercase">GLAM Cosmetic © {new Date().getFullYear()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}