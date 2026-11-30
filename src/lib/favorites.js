// ── Favoritos ───────────────────────────────────────────────
// Lista de ids de productos que la clienta marcó con ♡. Se guarda en su navegador.
import { atom, onMount } from 'nanostores';
import { useStore } from '@nanostores/react';
import { useHydrated } from './cart';

const KEY = 'glam_favs';
export const $favs = atom([]);

onMount($favs, () => {
  try { $favs.set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { /* sin storage */ }
  const unsub = $favs.listen(v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* */ } });
  const onStorage = e => { if (e.key === KEY) { try { $favs.set(JSON.parse(e.newValue) || []); } catch { /* */ } } };
  window.addEventListener('storage', onStorage);
  return () => { unsub(); window.removeEventListener('storage', onStorage); };
});

export function toggleFav(id) {
  const list = $favs.get();
  $favs.set(list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
}

// En el HTML generado siempre se ve vacío; los favoritos reales aparecen al cargar en el navegador
export function useFavs() {
  const favs = useStore($favs);
  const hydrated = useHydrated();
  return hydrated ? favs : [];
}
