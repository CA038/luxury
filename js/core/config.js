export const whatsapp = '50488340100';

export const money = (value) =>
  new Intl.NumberFormat('es-HN', {
    style: 'currency',
    currency: 'HNL',
  }).format(value);
