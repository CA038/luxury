import { money, whatsapp } from '../core/config.js';
import { read, save } from '../services/storage.js';

export function initCart() {
  let items = read('lux-cart', []);
  const dialog = document.querySelector('#cart');

  function render() {
    save('lux-cart', items);
    const countEl = document.querySelector('#count');
    if (countEl) {
      countEl.textContent = items.reduce((sum, item) => sum + item.qty, 0);
    }

    const list = document.querySelector('#cart-items');
    list.replaceChildren();

    items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'cart-row';

      const label = document.createElement('span');
      const unitPrice = item.price === null ? 'Consultar' : money(item.price);
      label.textContent = `${item.name} · ${unitPrice}`;

      const minus = document.createElement('button');
      minus.type = 'button';
      minus.textContent = '−';
      minus.setAttribute('aria-label', 'Reducir cantidad');
      minus.onclick = () => {
        if (--item.qty === 0) items.splice(index, 1);
        render();
      };

      const qty = document.createElement('span');
      qty.textContent = String(item.qty);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.textContent = '+';
      plus.setAttribute('aria-label', 'Aumentar cantidad');
      plus.onclick = () => {
        item.qty++;
        render();
      };

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Eliminar';
      remove.onclick = () => {
        items.splice(index, 1);
        render();
      };

      row.append(label, minus, qty, plus, remove);
      list.append(row);
    });

    const total = items.reduce(
      (sum, item) => sum + (item.price || 0) * item.qty,
      0
    );
    document.querySelector('#total').textContent =
      'Subtotal conocido: ' + money(total);
    document.querySelector('#send-order').disabled = !items.length;
  }

  const openBtn = document.querySelector('#cart-open');
  if (openBtn) openBtn.onclick = () => dialog.showModal();

  document.querySelector('#send-order').onclick = () => {
    const message =
      'Hola, quisiera solicitar este pedido:\n' +
      items
        .map(
          (item) =>
            `${item.qty} x ${item.name} (ficha ${item.id}, opción ${item.option + 1}): ${item.price === null ? 'Consultar' : money(item.price)}`
        )
        .join('\n');

    window.open(
      `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener'
    );
  };

  render();

  return (product, option) => {
    const existing = items.find(
      (item) => item.id === product.id && item.option === option
    );
    if (existing) {
      existing.qty++;
    } else {
      items.push({
        id: product.id,
        name: product.name,
        option,
        price: product.prices[option] ?? null,
        qty: 1,
      });
    }
    render();
    dialog.showModal();
  };
}
