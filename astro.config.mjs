// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://glamcosmetic.netlify.app',
  // Mantiene los espacios entre elementos en línea (p. ej. "Compra por <em>categoría</em>")
  compressHTML: true,
  integrations: [
    react(),
    sitemap({ filter: page => !page.includes('/admin') && !page.includes('/checkout') && !page.includes('/products/ver/') }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
