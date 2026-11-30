import { WHATSAPP_NUMBER } from './data';
import { localImg } from './images';

// ─── PERSISTENCIA ─────────────────────────────────────────
export const LS_KEY      = 'glam_admin_config';
export const IMPORT_KEY  = 'glam_import_done';

export function getAdminConfig() {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_CONFIG;
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_CONFIG;
  } catch { return DEFAULT_CONFIG; }
}
export function saveConfig(cfg) { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); }
export function uid() { return Math.random().toString(36).slice(2, 9); }

// Reels que usaba el proyecto Urriola (videos alojados en otra tienda; se pueden reemplazar
// por videos propios desde Admin → Configuración → Reels).
export const URRIOLA_REELS = [
  { id: 'r-1', title: '', visible: true,
    thumb: 'https://k-wowcosmetics.myshopify.com/cdn/shop/files/preview_images/23c9b841f0954e21ba00362c3514f02d.thumbnail.0000000000_600x.jpg?v=1771942403',
    src:   'https://k-wowcosmetics.myshopify.com/cdn/shop/videos/c/vp/23c9b841f0954e21ba00362c3514f02d/23c9b841f0954e21ba00362c3514f02d.HD-720p-1.6Mbps-76489213.mp4?v=0' },
  { id: 'r-2', title: '', visible: true,
    thumb: 'https://k-wowcosmetics.myshopify.com/cdn/shop/files/preview_images/bb933e0e621a4ffb91675f500aa1b7c3.thumbnail.0000000000_600x.jpg?v=1771942370',
    src:   'https://k-wowcosmetics.myshopify.com/cdn/shop/videos/c/vp/bb933e0e621a4ffb91675f500aa1b7c3/bb933e0e621a4ffb91675f500aa1b7c3.HD-720p-1.6Mbps-76489173.mp4?v=0' },
  { id: 'r-3', title: '', visible: true,
    thumb: '',
    src:   'https://k-wowcosmetics.myshopify.com/cdn/shop/videos/c/vp/bd08c2a6be7e4ad8a1377a6dda4d8829/bd08c2a6be7e4ad8a1377a6dda4d8829.HD-1080p-2.5Mbps-77820150.mp4?v=0' },
];

// ─── CONFIG POR DEFECTO ────────────────────────────────────
export const DEFAULT_CONFIG = {
  hero: {
    mode: 'slides',          // 'slides' | 'video'
    slides: [
      { id: 'sl-1', src: '/img/brochas-maquillaje.webp' },
      { id: 'sl-2', src: '/img/maquillaje-artista.webp' },
      { id: 'sl-3', src: '/img/rostro-maquillaje.webp' },
    ],
    videoSrc:       '',
    slideInterval:  5000,
    overlayOpacity: 50,
    tagline:   'Belleza · Poder',
    title:     'GLAM',
    titleSub:  'Cosmetic',
    subtitle:  'Tu glamour, sin límites',
  },
  cta: {
    type: 'color', src: '', overlayOpacity: 40,
    eyebrow: 'Explorar', title: 'Tu look,',
    titleItalic: 'perfecto.', buttonText: 'Ver productos',
  },
  categories: [
    { id: 'cat-1', label: 'Rostro', img: '/img/cat-rostro.webp', visible: true },
    { id: 'cat-2', label: 'Labios', img: '/img/cat-labios.webp', visible: true },
    { id: 'cat-3', label: 'Ojos',   img: '/img/cat-ojos.webp', visible: true },
    { id: 'cat-4', label: 'Uñas',   img: '/img/cat-unas.webp', visible: true },
    { id: 'cat-5', label: 'Piel',   img: '/img/cat-piel.webp', visible: true },
  ],
  editorial: [
    { id: 'ed-1', img: '/img/brochas-maquillaje.webp', label: 'Ver todos',     tag: 'Nueva Colección', link: '/products/' },
    { id: 'ed-2', img: '/img/maquillaje-artista.webp', label: 'Labios',        tag: 'Tendencia',       link: '/products/' },
    { id: 'ed-3', img: '/img/rostro-maquillaje.webp', label: 'Comprar ahora', tag: 'Más vendido',     link: '/products/' },
  ],
  editorialTitle:   'Vive el glam',
  editorialEyebrow: 'Editorial',
  reels: URRIOLA_REELS,
  reelsEyebrow: 'Descubrí',
  reelsTitle:   'GLAM en acción',
  general: {
    whatsapp:     WHATSAPP_NUMBER,
    brandColor:   '#D2006E',
    instagramUrl: '#',
    facebookUrl:  '#',
    aboutTitle:   'Belleza que empodera, glamour que inspira.',
    aboutText:    'En GLAM Cosmetic encontrarás los mejores productos de maquillaje y cuidado personal. Calidad premium, precios accesibles.',
    aboutImage:   '/img/rostro-maquillaje.webp',
  },
};


// Textos que quedaron guardados en inglés en el Admin → versión en español.
// Si en el Admin se escribe otro texto, se respeta tal cual.
const EN_TO_ES = {
  'Beauty · Power':  'Belleza · Poder',
  'Glam your world': 'Vive el glam',
  'Best Seller':     'Más vendido',
  'Shop by category':'Compra por categoría',
};
export const es = t => (typeof t === 'string' && EN_TO_ES[t.trim()]) || t;

// Config lista para mostrar: textos en español y fotos locales (public/img).
export function prepareConfig(c) {
  return {
    ...c,
    editorialTitle: es(c.editorialTitle),
    hero: c.hero && {
      ...c.hero,
      tagline: es(c.hero.tagline),
      slides: (c.hero.slides || []).map(s => ({ ...s, src: localImg(s.src) })),
    },
    cta: c.cta && { ...c.cta, src: localImg(c.cta.src) },
    categories: (c.categories || []).map(x => ({ ...x, img: localImg(x.img) })),
    editorial:  (c.editorial  || []).map(x => ({ ...x, img: localImg(x.img), tag: es(x.tag), label: es(x.label) })),
    general: c.general && { ...c.general, aboutImage: localImg(c.general.aboutImage) },
  };
}

