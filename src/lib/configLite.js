// Lectura liviana de la configuración visual (portada).
// Usa "firestore/lite": mucho más chico que el SDK completo, ideal para una sola lectura.
import { getFirestore, doc, getDoc } from 'firebase/firestore/lite';
import { app } from './firebaseApp';

export async function getConfigLite() {
  try {
    const snap = await getDoc(doc(getFirestore(app), 'site_config', 'visual'));
    if (!snap.exists()) return null;
    const data = snap.data();
    delete data._updatedAt;
    return data;
  } catch (err) {
    console.error('getConfigLite:', err);
    return null;
  }
}
