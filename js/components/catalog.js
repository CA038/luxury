import { money } from '../core/config.js';
import { read } from '../services/storage.js';

function normalizeText(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function appendHighlightedText(container, text, query) {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    container.textContent = text;
    return;
  }

  const normText = normalizeText(text);
  const firstToken = normalizeText(cleanQuery).split(/\s+/).find(Boolean);
  const index = firstToken ? normText.indexOf(firstToken) : -1;

  if (index === -1) {
    container.textContent = text;
    return;
  }

  const before = document.createTextNode(text.slice(0, index));
  const mark = document.createElement('mark');
  mark.textContent = text.slice(index, index + firstToken.length);
  const after = document.createTextNode(text.slice(index + firstToken.length));
  container.append(before, mark, after);
}

export function initCatalog(products, categories, onAdd, onRender = () => {}) {
  let category = null;
  let all = false;
  let onlyFavorites = false;
  let activeSuggestion = -1;

  const favorites = new Set(read('lux-favorites', []));
  const grid = document.querySelector('#products');
  const search = document.querySelector('#search');
  const suggestionsBox = document.querySelector('#search-suggestions');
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

  function matchesQuery(text, rawQuery) {
    const tokens = normalizeText(rawQuery).split(/\s+/).filter(Boolean);
    if (!tokens.length) return true;
    const target = normalizeText(text);
    return tokens.every((token) => target.includes(token));
  }

  function closeMobileMenu() {
    const navMenu = document.querySelector('#nav-menu');
    const menuToggle = document.querySelector('#menu-toggle');
    if (navMenu && navMenu.classList.contains('is-open')) {
      navMenu.classList.remove('is-open');
      if (menuToggle) {
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰';
      }
    }
  }

  function hideSuggestions() {
    if (!suggestionsBox) return;
    suggestionsBox.hidden = true;
    suggestionsBox.replaceChildren();
    activeSuggestion = -1;
    search.setAttribute('aria-expanded', 'false');
  }

  function selectCategory(c) {
    category = c;
    all = true;
    onlyFavorites = false;
    search.value = '';
    hideSuggestions();
    closeMobileMenu();
    render();
    document
      .querySelector('#catalogo')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function selectProductSuggestion(product) {
    search.value = product.name;
    category = null;
    all = true;
    onlyFavorites = false;
    hideSuggestions();
    closeMobileMenu();
    render();
    document
      .querySelector('#catalogo')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderSuggestions() {
    if (!suggestionsBox) return;
    const rawQuery = search.value.trim();
    if (!rawQuery) {
      hideSuggestions();
      return;
    }

    const matchingCats = order
      .filter((c) => matchesQuery(categories[c], rawQuery))
      .slice(0, 2);

    const matchingProducts = products
      .filter((p) =>
        matchesQuery(`${p.name} ${categories[p.category]}`, rawQuery)
      )
      .slice(0, 6 - matchingCats.length);

    suggestionsBox.replaceChildren();
    activeSuggestion = -1;

    if (!matchingCats.length && !matchingProducts.length) {
      const empty = document.createElement('div');
      empty.className = 'search-suggestions__empty';
      empty.textContent = `Sin sugerencias para "${rawQuery}"`;
      suggestionsBox.append(empty);
      suggestionsBox.hidden = false;
      search.setAttribute('aria-expanded', 'true');
      return;
    }

    matchingCats.forEach((c) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'search-suggestion';
      item.setAttribute('role', 'option');

      const info = document.createElement('div');
      info.className = 'search-suggestion__info';

      const title = document.createElement('span');
      title.className = 'search-suggestion__title';
      appendHighlightedText(title, categories[c], rawQuery);

      const meta = document.createElement('span');
      meta.className = 'search-suggestion__meta';
      meta.textContent = 'Categoría';

      info.append(title, meta);
      item.append(info);
      item.onmousedown = (e) => e.preventDefault();
      item.onclick = () => selectCategory(c);
      suggestionsBox.append(item);
    });

    matchingProducts.forEach((p) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'search-suggestion';
      item.setAttribute('role', 'option');

      const thumb = document.createElement('img');
      thumb.src = `assets/images/thumb-${p.id}.jpg`;
      thumb.alt = '';

      const info = document.createElement('div');
      info.className = 'search-suggestion__info';

      const title = document.createElement('span');
      title.className = 'search-suggestion__title';
      appendHighlightedText(title, p.name, rawQuery);

      const meta = document.createElement('span');
      meta.className = 'search-suggestion__meta';
      meta.textContent = categories[p.category];

      const price = document.createElement('span');
      price.className = 'search-suggestion__price';
      price.textContent = p.prices.length ? money(p.prices[0]) : 'Consultar';

      info.append(title, meta);
      item.append(thumb, info, price);
      item.onmousedown = (e) => e.preventDefault();
      item.onclick = () => selectProductSuggestion(p);
      suggestionsBox.append(item);
    });

    suggestionsBox.hidden = false;
    search.setAttribute('aria-expanded', 'true');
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
    if (favButton) favButton.classList.toggle('is-active', onlyFavorites);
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

    const selectedOption = p.prices.length ? 0 : -1;

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'button';
    addBtn.textContent = 'Agregar al pedido';
    addBtn.onclick = () => onAdd(p, selectedOption);

    actions.append(addBtn);
    card.append(mediaBtn, price, title, catLabel, detailBtn, actions);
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
    const query = search.value.trim();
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
        matchesQuery(`${p.name} ${categories[p.category]}`, query)
    );

    document.querySelector('#empty').hidden = items.length > 0;
    items.forEach((p, index) => grid.append(createProductCard(p, index)));

    onRender();
  }

  search.oninput = () => {
    category = null;
    all = true;
    onlyFavorites = false;
    renderSuggestions();
    render();
  };

  search.onfocus = () => {
    if (search.value.trim()) renderSuggestions();
  };

  search.onkeydown = (event) => {
    if (!suggestionsBox || suggestionsBox.hidden) return;
    const options = [
      ...suggestionsBox.querySelectorAll('.search-suggestion'),
    ];
    if (!options.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion + 1) % options.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeSuggestion =
        (activeSuggestion - 1 + options.length) % options.length;
    } else if (event.key === 'Enter' && activeSuggestion >= 0) {
      event.preventDefault();
      options[activeSuggestion].click();
      return;
    } else if (event.key === 'Escape') {
      hideSuggestions();
      return;
    } else {
      return;
    }

    options.forEach((opt, idx) =>
      opt.classList.toggle('is-selected', idx === activeSuggestion)
    );
  };

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.header__search')) {
      hideSuggestions();
    }
  });

  document.querySelector('#all-products').onclick = () => {
    category = null;
    all = true;
    onlyFavorites = false;
    search.value = '';
    hideSuggestions();
    render();
  };

  if (favButton) {
    favButton.onclick = () => {
      category = null;
      onlyFavorites = true;
      all = true;
      search.value = '';
      hideSuggestions();
      render();
    };
  }

  render();
}
