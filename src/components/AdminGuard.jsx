import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { getAppAuth } from '../lib/auth';
import Admin from './Admin';

// Solo muestra el panel si hay sesión iniciada; si no, va al login.
export default function AdminGuard() {
  const [status, setStatus] = useState('loading');

  useEffect(() => onAuthStateChanged(getAppAuth(), user => {
    if (user) setStatus('ok');
    else { setStatus('no'); window.location.replace('/admin/login/'); }
  }), []);

  if (status !== 'ok') return (
    <div className="min-h-[100svh] bg-[#0C0210] flex items-center justify-center" aria-busy="true">
      <svg className="animate-spin w-6 h-6 text-[#D2006E]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
      </svg>
      <span className="sr-only">Verificando sesión…</span>
    </div>
  );
  return <Admin />;
}
