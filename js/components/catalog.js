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

    button.onclick = () => selectCategory(c);

    categoryButtons.set(c, button);
    categoryList.append(button);
  });

  function selectCategory(c) {
    category = c;
    all = true;
    onlyFavorites = false;
    render();
    document
      .querySelector('#catalogo')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openDetail(product) {
    const detailContent = document.querySelector('#detail-content');
    detailContent.replaceChildren();

    const heading = document.createElement('h2');
    heading.textContent = product.name;

    const fullImg = document.createElement('img');
    fullImg.src = `assets/images/product-${product.id}.jpg`;
    fullImg.alt = `Ficha original del catálogo, página ${product.id}`;

    detailContent.append(heading, fullImg);
    document.querySelector('#detail').showModal();
  }

  function updateActiveFilters() {
    favButton.classList.toggle('is-active', onlyFavorites);
    categoryButtons.forEach((btn, c) => {
      btn.classList.toggle('is-active', category === c && !onlyFavorites);
    });
  }

  function createProductCard(p, index) {
    const card = document.createElement('article');
    card.className = 'product reveal';
    card.style.setProperty(
      '--reveal-delay',
      `${Math.min(index % 4, 3) * 80}ms`
    );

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

    const mediaBtn = document.createElement('button');
    mediaBtn.type = 'button';
    mediaBtn.className = 'product__media';
    mediaBtn.setAttribute('aria-label', `Ver ficha original de ${p.name}`);
    mediaBtn.onclick = () => openDetail(p);

    const thumb = document.createElement('img');
    thumb.src = `assets/images/thumb-${p.id}.jpg`;
    thumb.alt = p.name;
    thumb.loading = 'lazy';
    mediaBtn.append(thumb);

    const price = document.createElement('p');
    price.className = 'product__price';
    price.textContent = p.prices.length
      ? money(p.prices[0])
      : 'Consultar precio';

    const title = document.createElement('h3');
    title.textContent = p.name;

    const catLabel = document.createElement('span');
    catLabel.className = 'product__cat';
    catLabel.textContent = categories[p.category];

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'detail-link';
    detailBtn.textContent = 'Ver ficha original';
    detailBtn.onclick = () => openDetail(p);

    const actions = document.createElement('div');
    actions.className = 'product__actions';

    let selectedOption = p.prices.length ? 0 : -1;

    if (p.prices.length > 1) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', 'Presentación');
      p.prices.forEach((val, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = `Opción ${idx + 1} · ${money(val)}`;
        select.append(opt);
      });
      select.onchange = () => {
        selectedOption = Number(select.value);
        price.textContent = money(p.prices[selectedOption]);
      };
      actions.append(select);
    }

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'button';
    addBtn.textContent = 'Agregar al pedido';
    addBtn.onclick = () => onAdd(p, selectedOption);

    actions.append(addBtn);
    card.append(favBtn, mediaBtn, price, title, catLabel, detailBtn, actions);
    return card;
  }

  function createShowcaseRow(catIndex, imageIndex) {
    const row = document.createElement('div');
    row.className = 'catalog__showcase reveal';

    const banner = document.createElement('aside');
    banner.className = 'category-showcase';
    banner.style.setProperty(
      '--cat-bg',
      `url('../../assets/images/category-${imageIndex}.jpg')`
    );

    const heading = document.createElement('h3');
    heading.textContent = categories[catIndex];

    const list = document.createElement('ul');
    const catProducts = products.filter((p) => p.category === catIndex);
    catProducts.slice(0, 4).forEach((p) => {
      const li = document.createElement('li');
      li.textContent = p.name;
      list.append(li);
    });

    const viewAllBtn = document.createElement('button');
    viewAllBtn.type = 'button';
    viewAllBtn.className = 'category-showcase__link';
    viewAllBtn.textContent = 'Ver todo →';
    viewAllBtn.onclick = () => selectCategory(catIndex);

    banner.append(heading, list, viewAllBtn);
    row.append(banner);

    catProducts.slice(0, 4).forEach((p, idx) => {
      row.append(createProductCard(p, idx));
    });

    return row;
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const isShowcase = !all && !query && !onlyFavorites;

    document.querySelector('#catalog-title').textContent = onlyFavorites
      ? 'Favoritos'
      : category !== null
        ? categories[category]
        : all || query
          ? 'Catálogo completo'
          : 'Productos Destacados';

    updateActiveFilters();
    grid.replaceChildren();
    grid.classList.toggle('catalog__grid--rows', isShowcase);

    if (isShowcase) {
      document.querySelector('#empty').hidden = true;
      // Dos bloques destacados por categoría: Compuestos pulidores (0) y Cerámicos (3)
      [
        { cat: 0, img: 0 },
        { cat: 3, img: 2 },
      ].forEach(({ cat, img }) => {
        grid.append(createShowcaseRow(cat, img));
      });
      onRender();
      return;
    }

    const items = products.filter(
      (p) =>
        (category === null || p.category === category) &&
        (!onlyFavorites || favorites.has(p.id)) &&
        `${p.name} ${categories[p.category]}`.toLowerCase().includes(query)
    );

    document.querySelector('#empty').hidden = items.length > 0;
    items.forEach((p, index) => grid.append(createProductCard(p, index)));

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
