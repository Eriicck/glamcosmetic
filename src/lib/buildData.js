// Datos que se leen de Firebase AL GENERAR el sitio (npm run build / Netlify).
// Así el HTML ya trae la portada y los productos (rápido y visible para Google).
// Si Firebase no responde, se generan igual con los valores por defecto.
import { getConfigFromFirebase, getProducts, withTimeout } from './firebase';

// Firestore devuelve objetos especiales (Timestamp); los pasamos a datos simples.
const plain = v => JSON.parse(JSON.stringify(v, (k, val) =>
  val && typeof val === 'object' && typeof val.seconds === 'number' && typeof val.toDate === 'function'
    ? { seconds: val.seconds }
    : val));

export async function loadSiteConfig() {
  try {
    const cfg = await withTimeout(getConfigFromFirebase(), 10000, null);
    return cfg ? plain(cfg) : null;
  } catch (err) {
    console.warn('[build] No se pudo leer la configuración de Firebase:', err?.message);
    return null;
  }
}

export async function loadProducts() {
  try {
    const list = await withTimeout(getProducts(), 10000, []);
    return plain(list || []).filter(p => p.visible !== false);
  } catch (err) {
    console.warn('[build] No se pudieron leer los productos de Firebase:', err?.message);
    return [];
  }
}
