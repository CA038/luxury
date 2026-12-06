import { loadComponents } from './core/component-loader.js';
import { initCatalog } from './components/catalog.js';
import { initCart } from './components/cart.js';

function createRevealObserver() {
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  if (reducedMotion || !('IntersectionObserver' in window)) {
    return () => {
      document
        .querySelectorAll('.reveal')
        .forEach((el) => el.classList.add('is-visible'));
    };
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
  );

  return () => {
    document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
      observer.observe(el);
    });
  };
}

async function start() {
  await loadComponents();

  const [products, categories] = await Promise.all(
    ['products', 'categories'].map(async (name) => {
      const response = await fetch(`data/${name}.json`);
      if (!response.ok) throw Error('Data unavailable');
      return response.json();
    })
  );

  document
    .querySelectorAll(
      '.categories, .catalog__heading, .banner, .benefits, .social, .footer'
    )
    .forEach((el) => el.classList.add('reveal'));

  const observeReveals = createRevealObserver();
  const add = initCart();
  initCatalog(products, categories, add, observeReveals);
  observeReveals();

  document.querySelectorAll('[data-close]').forEach((button) => {
    button.onclick = () =>
      document.getElementById(button.dataset.close).close();
  });
}

start().catch((error) => {
  console.error(error);
  document.body.textContent =
    'No se pudo cargar el catálogo. Abre el proyecto mediante un servidor HTTP.';
});
