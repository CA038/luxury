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
      '.categories, .catalog__heading, .banner, .benefits, .footer'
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

  const menuToggle = document.querySelector('#menu-toggle');
  const navMenu = document.querySelector('#nav-menu');
  if (menuToggle && navMenu) {
    const closeMenu = () => {
      navMenu.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.textContent = '☰';
    };

    menuToggle.onclick = () => {
      const open = navMenu.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? '✕' : '☰';
    };

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
  }
}

start().catch((error) => {
  console.error(error);
  document.body.textContent =
    'No se pudo cargar el catálogo. Abre el proyecto mediante un servidor HTTP.';
});
