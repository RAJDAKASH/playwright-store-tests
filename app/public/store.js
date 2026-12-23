const $ = (selector) => document.querySelector(selector);
const money = (cents) => `$${(cents / 100).toFixed(2)}`;

async function api(method, path, body) {
  const response = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? 'Something went wrong. Please try again.'), { status: response.status });
  return data;
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

let cart = { items: [], total: 0 };
let latestSearch = 0;

async function setQuantity(id, quantity) {
  $('#confirmation').textContent = '';
  const alert = $('#checkout [role=alert]');
  try {
    renderCart(await api('PUT', '/api/cart', { id, quantity }));
    alert.textContent = '';
  } catch (error) {
    renderCart(cart);
    alert.textContent = error.message;
  }
}

function renderCart(next) {
  cart = next;
  $('#cart').replaceChildren(...cart.items.map((item) => {
    const input = el('input', { type: 'number', min: 0, max: 9, value: item.quantity });
    input.setAttribute('aria-label', `Quantity of ${item.name}`);
    input.addEventListener('change', () => setQuantity(item.id, input.valueAsNumber));
    return el('li', {}, el('span', { textContent: item.name }), input, el('span', { textContent: money(item.subtotal) }));
  }));
  $('#total').textContent = money(cart.total);
}

async function showProducts() {
  const search = ++latestSearch;
  const products = await api('GET', `/api/products?q=${encodeURIComponent($('#search').value)}`);
  if (search !== latestSearch) return;
  $('#products').replaceChildren(...products.map((product) => {
    const button = el('button', { type: 'button', textContent: 'Add to cart' });
    button.setAttribute('aria-label', `Add to cart: ${product.name}`);
    button.addEventListener('click', () => {
      const inCart = cart.items.find((item) => item.id === product.id)?.quantity ?? 0;
      return setQuantity(product.id, inCart + 1);
    });
    return el('li', {}, el('span', { textContent: product.name }), el('span', { textContent: money(product.price) }), button);
  }));
  $('#no-results').hidden = products.length > 0;
}

async function openStore() {
  renderCart(await api('GET', '/api/cart'));
  await showProducts();
  $('#login').hidden = true;
  $('#store').hidden = false;
}

$('#login').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await api('POST', '/api/login', Object.fromEntries(new FormData(event.target)));
    await openStore();
  } catch (error) {
    $('#login [role=alert]').textContent = error.message;
  }
});

$('#search').addEventListener('input', showProducts);

$('#checkout').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('button');
  const alert = form.querySelector('[role=alert]');
  if (button.disabled) return;
  button.disabled = true;
  alert.textContent = '';
  try {
    const order = await api('POST', '/api/orders', Object.fromEntries(new FormData(form)));
    form.reset();
    renderCart({ items: [], total: 0 });
    $('#confirmation').textContent = `Order ${order.number} placed. You paid ${money(order.total)}.`;
  } catch (error) {
    alert.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

openStore().catch(() => { $('#login').hidden = false; });
