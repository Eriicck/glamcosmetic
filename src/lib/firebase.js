import { app } from './firebaseApp';
import {
  getFirestore, collection, doc,
  getDocs, addDoc, updateDoc, deleteDoc, getDoc, setDoc,
  query, orderBy, onSnapshot, serverTimestamp, writeBatch
} from 'firebase/firestore';



export const db = getFirestore(app);

// ── PRODUCTOS — lectura única ──────────────────────────────
export async function getProducts() {
  const snap = await getDocs(query(collection(db, 'products'), orderBy('createdAt', 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── PRODUCTOS — escucha en tiempo real ────────────────────
export function subscribeProducts(onUpdate, onError) {
  const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
  return onSnapshot(q,
    snap => onUpdate(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
    err  => { console.error('subscribeProducts:', err); onError?.(err); }
  );
}

// ── PRODUCTO — uno solo, en tiempo real (página de producto) ──
export function subscribeProduct(id, onUpdate, onError) {
  return onSnapshot(doc(db, 'products', id),
    snap => onUpdate(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    err  => { console.error('subscribeProduct:', err); onError?.(err); }
  );
}

// ── PRODUCTO — crear ───────────────────────────────────────
export async function createProduct(data) {
  const ref = await addDoc(collection(db, 'products'), {
    ...sanitize(data),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// ── PRODUCTO — actualizar ──────────────────────────────────
export async function updateProduct(id, data) {
  await updateDoc(doc(db, 'products', id), {
    ...sanitize(data),
    updatedAt: serverTimestamp(),
  });
}

// ── PRODUCTO — eliminar ────────────────────────────────────
export async function deleteProduct(id) {
  await deleteDoc(doc(db, 'products', id));
}

// ── PRODUCTOS — sincronizar batch ──────────────────────────
export async function syncProductsToFirebase(products) {
  const batch = writeBatch(db);
  const updates = [];
  for (const p of products) {
    const clean = sanitize(p);
    if (p.firebaseId) {
      batch.update(doc(db, 'products', p.firebaseId), { ...clean, updatedAt: serverTimestamp() });
    } else {
      const ref = doc(collection(db, 'products'));
      batch.set(ref, { ...clean, createdAt: serverTimestamp() });
      updates.push({ localId: p.id, ref });
    }
  }
  await batch.commit();
  return products.map(p => {
    if (p.firebaseId) return p;
    const u = updates.find(x => x.localId === p.id);
    return u ? { ...p, firebaseId: u.ref.id } : p;
  });
}

// ── PRODUCTO — patch campos específicos ───────────────────
export async function patchProduct(firebaseId, fields) {
  if (!firebaseId) return;
  await updateDoc(doc(db, 'products', firebaseId), {
    ...fields,
    updatedAt: serverTimestamp(),
  });
}

// ── PEDIDOS ────────────────────────────────────────────────
// Código corto y legible para identificar el pedido (va también en el WhatsApp)
export function newOrderCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I para evitar confusiones
  const rnd = new Uint32Array(6);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(rnd);
  else for (let i = 0; i < rnd.length; i++) rnd[i] = Math.floor(Math.random() * 1e9);
  return 'GLAM-' + Array.from(rnd, n => chars[n % chars.length]).join('');
}

// Guarda el pedido con su código como ID (se crea desde el checkout, sin sesión)
export async function saveOrder({ code, form, cart, total, unitPrice }) {
  await setDoc(doc(db, 'orders', code), {
    code,
    client:    { nombre: form.nombre.trim(), apellido: form.apellido.trim(), email: form.email?.trim() || null, telefono: form.telefono?.trim() || null },
    metodo:    form.metodo,
    direccion: form.metodo === 'shipping'
      ? { direccion: form.direccion.trim(), ciudad: form.ciudad.trim(), estado: form.estado?.trim() || null }
      : null,
    notas:     form.notas?.trim() || null,
    items:     cart.map(i => ({
      id: i.id, name: i.name, brand: i.brand || null, image: i.image || null,
      quantity: i.quantity,
      price: unitPrice ? unitPrice(i) : Number(i.price),   // precio cobrado (con oferta)
      listPrice: Number(i.price),                          // precio normal
    })),
    total:     Math.round(total * 100) / 100,
    status:    'pending',
    createdAt: serverTimestamp(),
  });
  return code;
}

// Pedidos en tiempo real (solo con sesión del Admin)
export function subscribeOrders(onUpdate, onError) {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(q,
    snap => onUpdate(snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))),
    err  => { console.error('subscribeOrders:', err); onError?.(err); }
  );
}

export async function updateOrderStatus(id, status) {
  await updateDoc(doc(db, 'orders', id), { status, updatedAt: serverTimestamp() });
}

export async function deleteOrder(id) {
  await deleteDoc(doc(db, 'orders', id));
}

// ── CONFIG VISUAL — guardar en Firebase ────────────────────
// Al guardar desde el Admin, todos los dispositivos ven el cambio.
export async function saveConfigToFirebase(config) {
  try {
    // JSON.parse/stringify elimina undefined que Firestore rechaza
    const clean = JSON.parse(JSON.stringify(config));
    await setDoc(doc(db, 'site_config', 'visual'), {
      ...clean,
      _updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('saveConfigToFirebase:', err);
    throw err;
  }
}

// ── Lectura con tiempo límite (para no colgar la generación del sitio) ──
export function withTimeout(promise, ms = 10000, fallback = null) {
  return Promise.race([promise, new Promise(r => setTimeout(() => r(fallback), ms))]);
}

// ── CONFIG VISUAL — leer desde Firebase ───────────────────
// El frontend llama esto al montar para tener la config más reciente.
export async function getConfigFromFirebase() {
  try {
    const snap = await getDoc(doc(db, 'site_config', 'visual'));
    if (!snap.exists()) return null;
    const data = snap.data();
    delete data._updatedAt;
    return data;
  } catch (err) {
    console.error('getConfigFromFirebase:', err);
    return null;
  }
}

// ── CLOUDINARY ─────────────────────────────────────────────
export async function uploadToCloudinary(file) {
  const isVideo = file.type.startsWith('video/');
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', 'urriola_uploads'); // ← reemplazar por el de GLAM
  const endpoint  = isVideo ? 'video' : 'image';
  const cloudName = 'dls6empbg'; // ← reemplazar por el cloud name de GLAM
  const res  = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${endpoint}/upload`, { method: 'POST', body: formData });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.secure_url;
}

export const uploadImage = uploadToCloudinary;

// ── AUTH ── ver lib/auth.js (separado para no cargarlo en la tienda)

// ── HELPERS ────────────────────────────────────────────────
function sanitize(p) {
  const { id, firebaseId, createdAt, ...rest } = p;
  const clean = {};
  for (const [k, v] of Object.entries(rest)) {
    clean[k] = v === undefined ? null : v;
  }
  return clean;
}