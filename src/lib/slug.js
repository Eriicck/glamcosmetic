// Direcciones de producto: /products/<nombre-del-producto>-<id en minúsculas>/
// El id de Firebase va al final: si se cambia el nombre, el enlace viejo sigue funcionando.
// Todo en minúsculas porque Netlify convierte las direcciones a minúsculas.

export function slugify(text = '') {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // quita acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');
}

export const productSlug = p => `${slugify(p.name) || 'producto'}-${String(p.id).toLowerCase()}`;
export const productUrl  = p => `/products/${productSlug(p)}/`;

// El id (en minúsculas) es lo que está después del último "-"; se compara sin distinguir mayúsculas
export function idFromSlug(slug = '') {
  const clean = String(slug).replace(/\/+$/, '');
  return clean.slice(clean.lastIndexOf('-') + 1).toLowerCase();
}
