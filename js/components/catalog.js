import { money } from '../core/config.js';
import { read, save } from '../services/storage.js';

export function initCatalog(products, categories, onAdd, onRender = () => {}) {
  let category = null;
  let all = false;
  let onlyFavorites = false;

  const favorites = new Set(read('lux-favorites', []));
  const grid = document.querySelector('#products');
  const search = document.querySelector('#search');
  const favButton = document.querySelector('#favorites');
  const order = [0, 1, 3, 4, 2, 5];
  const categoryList = document.querySelector('#category-list');
  const categoryButtons = new Map();

  order.forEach((c, i) => {
    const button = document.createElement('button');
    button.type = 'button';

    const img = document.createElement('img');
    img.src = `assets/images/category-${i}.jpg`;
    img.alt = '';

    const label = document.createTextNode(categories[c]);
    button.append(img, label);

    button.onclick = () => {
      category = c;
      all = true;
      onlyFavorites = false;
      render();
      document
        .querySelector('#catalogo')
        .scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    categoryButtons.set(c, button);
    categoryList.append(button);
  });

  function updateActiveFilters() {
    favButton.classList.toggle('is-active', onlyFavorites);
    categoryButtons.forEach((btn, c) => {
      btn.classList.toggle('is-active', category === c && !onlyFavorites);
    });
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    let items = products.filter(
      (p) =>
        (category === null || p.category === category) &&
        (!onlyFavorites || favorites.has(p.id)) &&
        `${p.name} ${categories[p.category]}`.toLowerCase().includes(query)
    );

    if (!all && !query && !onlyFavorites) {
      items = [3, 57, 39, 26]
        .map((id) => products.find((p) => p.id === id))
        .filter(Boolean);
    }

    document.querySelector('#catalog-title').textContent = onlyFavorites
      ? 'Favoritos'
      : category !== null
        ? categories[category]
        : all || query
          ? 'Catálogo completo'
          : 'Productos Destacados';

    updateActiveFilters();
    grid.replaceChildren();
    document.querySelector('#empty').hidden = items.length > 0;

    items.forEach((p, index) => {
      const card = document.createElement('article');
      card.className = 'product reveal';
      card.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 90}ms`);

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'favorite';
      favBtn.setAttribute('aria-label', 'Favorito');
      favBtn.textContent = favorites.has(p.id) ? '♥' : '♡';
      favBtn.onclick = () => {
        if (favorites.has(p.id)) favorites.delete(p.id);
        else favorites.add(p.id);
        save('lux-favorites', [...favorites]);
        render();
      };

      const thumb = document.createElement('img');
      thumb.src = `assets/images/thumb-${p.id}.jpg`;
      thumb.alt = p.name;
      thumb.loading = 'lazy';

      const title = document.createElement('h3');
      title.textContent = p.name;

      const price = document.createElement('p');
      price.textContent = p.prices.length
        ? money(p.prices[0])
        : 'Consultar precio';

      const detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'detail-link';
      detailBtn.textContent = 'Ver ficha original';
      detailBtn.onclick = () => {
        const detailContent = document.querySelector('#detail-content');
        detailContent.replaceChildren();

        const heading = document.createElement('h2');
        heading.textContent = p.name;

        const fullImg = document.createElement('img');
        fullImg.src = `assets/images/product-${p.id}.jpg`;
        fullImg.alt = `Ficha original del catálogo, página ${p.id}`;

        detailContent.append(heading, fullImg);
        document.querySelector('#detail').showModal();
      };

      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Presentación');
      if (p.prices.length) {
        p.prices.forEach((val, idx) => {
          const opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = `Opción ${idx + 1} · ${money(val)}`;
          select.append(opt);
        });
      } else {
        const opt = document.createElement('option');
        opt.value = '-1';
        opt.textContent = 'Consultar';
        select.append(opt);
      }

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'button';
      addBtn.textContent = 'Agregar al pedido';
      addBtn.onclick = () => onAdd(p, Number(select.value));

      card.append(favBtn, thumb, title, price, detailBtn, select, addBtn);
      grid.append(card);
    });

    onRender();
  }

  search.oninput = () => {
    category = null;
    all = true;
    onlyFavorites = false;
    render();
  };

  document.querySelector('#all-products').onclick = () => {
    category = null;
    all = true;
    onlyFavorites = false;
    search.value = '';
    render();
  };

  favButton.onclick = () => {
    category = null;
    onlyFavorites = true;
    all = true;
    search.value = '';
    render();
  };

  render();
}
