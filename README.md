# GLAM Cosmetic — tienda web

Sitio hecho con **Astro** + componentes de **React**, datos en **Firebase** y publicado en **Netlify**.

## Cómo trabajar en tu computadora

Todos los comandos se corren en una terminal **dentro de la carpeta `glamweb`**
(`C:\Users\DELL\Documents\Paginas\GLAM Cosmetic\glamweb`).

| Para…                                   | Comando           | Dónde se ve              |
|-----------------------------------------|-------------------|--------------------------|
| Instalar dependencias (solo la 1.ª vez) | `npm install`     | —                        |
| Ver la web mientras editas              | `npm run dev`     | http://localhost:4321    |
| Generar la versión final                | `npm run build`   | carpeta `dist/`          |
| Probar la versión final                 | `npm run preview` | http://localhost:4321    |

Netlify ejecuta `npm run build` solo cada vez que se sube un cambio a GitHub.

## Estructura

```
src/
  pages/            Una página por ruta: /, /products, /products/<nombre>-<id>/ (una por producto),
                    /checkout, /admin, /admin/login, 404
  layouts/          Layout.astro: <head>, SEO, fuentes, carrito y animaciones comunes
  components/       Componentes React (portada, tienda, producto, checkout, carrito…)
    Admin.jsx       Estructura del panel (menú, guardar, sesión)
    admin/          Secciones del panel: Dashboard, Orders, Products, Categories, Appearance, ui
  lib/
    cart.js         Carrito compartido entre páginas (se guarda en el navegador)
    firebase.js     Productos, pedidos y configuración en Firebase
    configLite.js   Lectura liviana de la configuración de portada
    auth.js         Inicio de sesión del panel
    siteConfig.js   Textos e imágenes por defecto de la portada
    images.js       Fotos locales (public/img) y sus textos alternativos
    slug.js         Direcciones de producto (/products/<nombre>-<id>/)
    reveal.js       Animaciones de entrada al hacer scroll
public/img/         Fotos del sitio (WebP)
```

## Cómo se actualiza el contenido

- **Al publicar**, la portada y el catálogo se generan con lo que haya en Firebase
  (HTML listo para Google y carga rápida).
- **En el navegador**, la portada y los productos se actualizan solos con lo último guardado
  en el Admin, sin necesidad de volver a publicar.

## Pedidos (historial en el Admin)

Cada pedido que se envía por WhatsApp desde el checkout también se guarda en Firebase
(colección `orders`) con un código como `GLAM-7KQ4ZP`, que aparece en el mensaje de WhatsApp.
En el Admin, la pestaña **Pedidos** permite verlos, cambiar su estado, escribir a la clienta,
eliminarlos y descargarlos en CSV (se abre con Excel).

Si el Admin muestra *"No se pudieron leer los pedidos"* o los pedidos nuevos no aparecen,
hay que ajustar las reglas en **Firebase Console → Firestore Database → Reglas**,
agregando este bloque dentro de `match /databases/{database}/documents { … }`
(sin borrar las reglas que ya existen):

```
match /orders/{orderId} {
  // Cualquier clienta puede CREAR su pedido (solo como "pendiente")…
  allow create: if request.resource.data.status == 'pending'
                && request.resource.data.items is list
                && request.resource.data.items.size() > 0
                && request.resource.data.items.size() <= 100;
  // …pero solo el Admin (con sesión) puede verlos, cambiarlos o borrarlos.
  allow read, update, delete: if request.auth != null;
}
```

## Páginas de producto

Cada producto tiene su página en `/products/<nombre>-<id>/`, generada al publicar (rápida y visible
para Google). Si se crea un producto nuevo en el Admin, su página funciona al instante igual:
Netlify muestra una página de respaldo que lo busca en Firebase, y en la próxima publicación
queda generada como las demás.
