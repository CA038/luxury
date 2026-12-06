export async function loadComponents() {
  await Promise.all(
    [...document.querySelectorAll('[data-component]')].map(async (node) => {
      const response = await fetch(`components/${node.dataset.component}.html`);
      if (!response.ok) throw Error('Component unavailable');
      node.innerHTML = await response.text();
    })
  );
}
