// ── Fotos locales (public/img) ─────────────────────────────
// La configuración guardada en el Admin (Firebase) todavía apunta a links externos
// (Unsplash, Pinterest). Este mapa los cambia por la copia local para no depender de ellos.
// Las fotos nuevas que se suban desde el Admin (Cloudinary) se usan tal cual.

export const IMG = {
  brochas:      '/img/brochas-maquillaje.webp',
  artista:      '/img/maquillaje-artista.webp',
  rostro:       '/img/rostro-maquillaje.webp',
  heroPin:      '/img/hero-pin.webp',
  catOjos:      '/img/cat-ojos.webp',
  catRostro:    '/img/cat-rostro.webp',
  catLabios:    '/img/cat-labios.webp',
  catUnas:      '/img/cat-unas.webp',
  catPiel:      '/img/cat-piel.webp',
  fondoExplorar:'/img/fondo-explorar.webp',
  fondoCta:     '/img/fondo-cta.webp',
};

// Clave = parte única del link externo (sin parámetros de tamaño)
const EXTERNAL_TO_LOCAL = {
  'photo-1596462502278-27bfdc403348': IMG.brochas,
  'photo-1522338242992-e1a54906a8da': IMG.artista,
  'photo-1487412947147-5cebf100ffc2': IMG.rostro,
  'photo-1604654894610-df63bc536371': IMG.catUnas,
  // Fotos de Unsplash que ya no existen → reemplazo equivalente
  'photo-1614159366559-20c0c9fdf7e9': IMG.catRostro,
  'photo-1586495777744-4e6232bf6270': IMG.catLabios,
  'photo-1605462863863-10d9e47e15ee': IMG.catOjos,
  'photo-1556228453-efd6c1ff04f6':    IMG.catPiel,
  '73e0157b500d6cebb849dda8e5cda469': IMG.heroPin,
  '2fde24473d9c119afd56675ee5146e21': IMG.catOjos,
  '90c94f3abb2f5a9a35046a07a73e6aed': IMG.catRostro,
  '60fcde0b4078991c3ebc9827089d00fe': IMG.catLabios,
  'c0fabae7d24e4c0624383c373f177cae': IMG.catPiel,
  'parallax-look_zjbzlf':             IMG.fondoCta,
  'photo-1522338242992-e1a54906a8da_k3opyl': IMG.fondoExplorar,
};

// Descripción de cada foto local (texto alternativo)
const ALTS = {
  [IMG.brochas]:   'Brochas y productos de maquillaje',
  [IMG.artista]:   'Maquilladora aplicando maquillaje con brocha',
  [IMG.rostro]:    'Rostro de mujer con maquillaje profesional',
  [IMG.heroPin]:   'Productos de maquillaje GLAM Cosmetic',
  [IMG.catOjos]:   'Maquillaje de ojos',
  [IMG.catRostro]: 'Maquillaje para el rostro',
  [IMG.catLabios]: 'Labiales y maquillaje de labios',
  [IMG.catUnas]:   'Uñas pintadas con esmalte',
  [IMG.catPiel]:   'Productos para el cuidado de la piel',
};
export const altFor = (src, fallback = 'GLAM Cosmetic') => ALTS[src] || fallback;

export function localImg(url) {
  if (!url || typeof url !== 'string') return url;
  // Rutas viejas en .jpg (antes de optimizar a WebP)
  const old = url.match(/^\/img\/([a-z-]+)\.jpe?g$/);
  if (old && Object.values(IMG).includes(`/img/${old[1]}.webp`)) return `/img/${old[1]}.webp`;
  if (!/^https?:\/\//.test(url)) return url;
  // Las claves más largas primero (evita que "photo-…e8da" gane a "photo-…e8da_k3opyl")
  const key = Object.keys(EXTERNAL_TO_LOCAL)
    .sort((a, b) => b.length - a.length)
    .find(k => url.includes(k));
  return key ? EXTERNAL_TO_LOCAL[key] : url;
}
