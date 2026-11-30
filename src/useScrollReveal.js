import { useEffect } from 'react';

// Anima en todo el sitio los elementos con la clase "glam-reveal" cuando entran en pantalla.
// También detecta elementos que aparecen después (p. ej. productos que llegan de Firebase).
export default function useScrollReveal() {
  useEffect(() => {
    const pending = new Set();

    const reveal = el => {
      pending.delete(el);
      el.classList.add('glam-revealed');
      // Quitar el retraso escalonado después de entrar, para que los hover respondan al instante
      setTimeout(() => el.classList.remove('glam-reveal-d1', 'glam-reveal-d2', 'glam-reveal-d3', 'glam-reveal-d4'), 1400);
    };

    if (typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll('.glam-reveal').forEach(reveal);
      return;
    }

    const io = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
      }),
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    const watch = el => { pending.add(el); io.observe(el); };

    const scan = root => {
      if (!(root instanceof Element)) return;
      if (root.matches('.glam-reveal:not(.glam-revealed)')) watch(root);
      root.querySelectorAll('.glam-reveal:not(.glam-revealed)').forEach(watch);
    };

    // Respaldo: con un scroll muy rápido el observer puede "saltarse" elementos.
    // Todo lo que ya quedó por encima de la pantalla se muestra igual.
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        pending.forEach(el => {
          if (!el.isConnected) { pending.delete(el); return; }
          const r = el.getBoundingClientRect();
          if (r.height && r.top < window.innerHeight) { reveal(el); io.unobserve(el); }
        });
      });
    };

    scan(document.body);
    // Nuevos elementos, o elementos cuyo className React reescribió (y perdieron .glam-revealed)
    const mo = new MutationObserver(muts => muts.forEach(m => {
      if (m.type === 'attributes') {
        if (m.target.matches?.('.glam-reveal:not(.glam-revealed)')) watch(m.target);
      } else {
        m.addedNodes.forEach(scan);
      }
    }));
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => { io.disconnect(); mo.disconnect(); window.removeEventListener('scroll', onScroll); };
  }, []);
}
