// Direcciones de producto: /products/<nombre-del-producto>-<id>/
// El id de Firebase va al final: si se cambia el nombre, el enlace viejo sigue funcionando.

export function slugify(text = '') {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')   // quita acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');
}

export const productSlug = p => `${slugify(p.name) || 'producto'}-${p.id}`;
export const productUrl  = p => `/products/${productSlug(p)}/`;

// El id de Firestore no tiene guiones: es lo que está después del último "-"
export function idFromSlug(slug = '') {
  const clean = String(slug).replace(/\/+$/, '');
  return clean.slice(clean.lastIndexOf('-') + 1);
}
