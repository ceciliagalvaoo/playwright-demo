'use strict';

// Planted bugs, switched on with ?bug=sort or ?bug=total in the address (for your tests to find)
const BUGS = new URLSearchParams(location.search).get('bug') || '';
const money = (n) => '€' + n.toFixed(2);
const JSON_HEADERS = { 'Content-Type': 'application/json' };

const state = {
  user: null,
  products: null,
  loading: false,
  loadError: false,
  filters: { q: '', sort: 'name', inStock: false },
  cart: JSON.parse(localStorage.getItem('cart') || '[]'),      // [{ id, qty }]
  promo: false,
  afterLogin: null,
};
const $app = document.getElementById('app');

// ---------------------------------------------------------------- helpers
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, '');
    else if (value !== false && value != null) el.setAttribute(key, value);
  }
  for (const child of children.flat()) el.append(child);
  return el;
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(state.cart));
  document.getElementById('cart-count').textContent = String(state.cart.reduce((n, item) => n + item.qty, 0));
}

function toast(message) {
  const el = h('div', { class: 'toast', 'data-testid': 'toast' }, message);
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), 3000);                          // toasts disappear after 3 seconds
}

const productById = (id) => (state.products || []).find((p) => p.id === id);

function cartTotal() {
  return state.cart.reduce((sum, item) => {
    const p = productById(item.id);
    return sum + (BUGS === 'total' ? p.price : p.price * item.qty);   // planted bug: the quantity is ignored
  }, 0);
}

function renderUser() {
  document.getElementById('user-area').replaceChildren(
    ...(state.user
      ? [h('span', { 'data-testid': 'user-email' }, state.user.email), h('button', { type: 'button', onclick: signOut }, 'Sign out')]
      : [h('a', { href: '#/login' }, 'Sign in')]));
}

async function signOut() {
  await fetch('/api/logout', { method: 'POST' });
  state.user = null;
  renderUser();
  location.hash = '#/products';
  route();
}

// ---------------------------------------------------------------- products
async function loadProducts() {
  if (state.loading) return;
  state.loading = true;
  state.loadError = false;
  try {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    state.products = await res.json();
  } catch {
    state.loadError = true;
  } finally {
    state.loading = false;
  }
  route();
}

function withProducts(render) {
  if (state.products) return render();
  if (state.loadError) {
    $app.append(
      h('div', { role: 'alert', class: 'banner error' }, 'Could not load the books.'),
      h('button', { type: 'button', onclick: () => { state.loadError = false; route(); } }, 'Retry'));
    return;
  }
  $app.append(h('p', { role: 'status', 'data-testid': 'loading' }, 'Loading books…'));
  loadProducts();
}

function visibleProducts() {
  let list = state.products.slice();
  const q = state.filters.q.trim().toLowerCase();
  if (q) list = list.filter((p) => `${p.title} ${p.author}`.toLowerCase().includes(q));
  if (state.filters.inStock) list = list.filter((p) => p.stock > 0);
  const sorters = {
    'name': (a, b) => a.title.localeCompare(b.title),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => (BUGS === 'sort' ? a.price - b.price : b.price - a.price),   // planted bug: "high to low" sorts low to high
  };
  return list.sort(sorters[state.filters.sort]);
}

function addToCart(id) {
  const p = productById(id);
  const item = state.cart.find((i) => i.id === id);
  if (item) {
    if (item.qty >= p.stock) return toast(`Only ${p.stock} in stock`);
    item.qty += 1;
  } else {
    state.cart.push({ id, qty: 1 });
  }
  saveCart();
  toast(`Added "${p.title}" to cart`);
}

function productCard(p) {
  const out = p.stock === 0;
  return h('article', { class: 'card', 'data-testid': `book-${p.id}` },
    h('h3', {}, p.title),
    h('p', { class: 'author' }, p.author),
    h('p', { class: 'price' }, money(p.price)),
    h('p', { class: 'stock' }, out ? 'Out of stock' : `${p.stock} in stock`),
    h('button', { type: 'button', disabled: out, onclick: () => addToCart(p.id) }, 'Add to cart'));
}

function fillList(list) {
  const items = visibleProducts();
  list.replaceChildren(
    h('p', { class: 'count', 'data-testid': 'result-count' }, `${items.length} book${items.length === 1 ? '' : 's'}`),
    ...(items.length ? items.map(productCard) : [h('p', { 'data-testid': 'empty' }, 'No books found.')]));
}

function renderProducts() {
  $app.replaceChildren(h('h1', {}, 'Books'));
  withProducts(() => {
    const list = h('section', { id: 'book-list', 'aria-label': 'Book list' });
    const option = (value, text) => h('option', { value, selected: state.filters.sort === value }, text);
    const controls = h('form', { class: 'controls', onsubmit: (e) => e.preventDefault() },
      h('label', { for: 'search' }, 'Search books'),
      h('input', { id: 'search', type: 'search', value: state.filters.q,
        oninput: (e) => { state.filters.q = e.target.value; fillList(list); } }),
      h('label', { for: 'sort' }, 'Sort by'),
      h('select', { id: 'sort', onchange: (e) => { state.filters.sort = e.target.value; fillList(list); } },
        option('name', 'Title (A–Z)'), option('price-asc', 'Price (low to high)'), option('price-desc', 'Price (high to low)')),
      h('label', {},
        h('input', { id: 'in-stock', type: 'checkbox', checked: state.filters.inStock,
          onchange: (e) => { state.filters.inStock = e.target.checked; fillList(list); } }),
        ' In stock only'));
    $app.append(controls, list);
    fillList(list);
  });
}

// ---------------------------------------------------------------- cart
function changeQty(id, delta) {
  state.cart.find((i) => i.id === id).qty += delta;
  saveCart();
  renderCart();
}

function removeItem(id) {
  const p = productById(id);
  if (!confirm(`Remove "${p.title}" from the cart?`)) return;       // a native confirm() dialog
  state.cart = state.cart.filter((i) => i.id !== id);
  saveCart();
  toast(`Removed "${p.title}"`);
  renderCart();
}

function renderCart() {
  $app.replaceChildren(h('h1', {}, 'Your cart'));
  withProducts(() => {
    if (state.cart.length === 0) {
      $app.append(h('p', { 'data-testid': 'cart-empty' }, 'Your cart is empty.'), h('a', { href: '#/products' }, 'Browse books'));
      return;
    }
    const rows = state.cart.map((item) => {
      const p = productById(item.id);
      return h('tr', { 'data-testid': `cart-row-${p.id}` },
        h('td', {}, p.title),
        h('td', {}, money(p.price)),
        h('td', {},
          h('button', { type: 'button', 'aria-label': `Decrease quantity of ${p.title}`, disabled: item.qty <= 1, onclick: () => changeQty(item.id, -1) }, '−'),
          h('span', { class: 'qty', 'data-testid': `qty-${p.id}` }, String(item.qty)),
          h('button', { type: 'button', 'aria-label': `Increase quantity of ${p.title}`, disabled: item.qty >= p.stock, onclick: () => changeQty(item.id, 1) }, '+')),
        h('td', {}, money(p.price * item.qty)),
        h('td', {}, h('button', { type: 'button', 'aria-label': `Remove ${p.title}`, onclick: () => removeItem(item.id) }, 'Remove')));
    });
    $app.append(
      h('table', {},
        h('thead', {}, h('tr', {}, ...['Book', 'Price', 'Quantity', 'Subtotal', ''].map((t) => h('th', {}, t)))),
        h('tbody', {}, ...rows)),
      h('p', {}, 'Total: ', h('strong', { 'data-testid': 'total' }, money(cartTotal()))),
      h('a', { class: 'button', href: '#/checkout' }, 'Checkout'));
  });
}

// ---------------------------------------------------------------- login
function renderLogin() {
  const error = h('p', { class: 'error', role: 'alert', hidden: true });
  const form = h('form', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    error.hidden = true;
    const res = await fetch('/api/login', { method: 'POST', headers: JSON_HEADERS,
      body: JSON.stringify({ email: form.elements.email.value, password: form.elements.password.value }) });
    if (!res.ok) { error.textContent = 'Invalid email or password'; error.hidden = false; return; }
    state.user = await res.json();
    renderUser();
    const next = state.afterLogin || '#/products';
    state.afterLogin = null;
    location.hash = next;
    route();
  } },
    h('div', { class: 'field' }, h('label', { for: 'email' }, 'Email'), h('input', { id: 'email', name: 'email', type: 'email', autocomplete: 'username' })),
    h('div', { class: 'field' }, h('label', { for: 'password' }, 'Password'), h('input', { id: 'password', name: 'password', type: 'password', autocomplete: 'current-password' })),
    error,
    h('button', { type: 'submit' }, 'Sign in'));
  $app.replaceChildren(h('h1', {}, 'Sign in'), state.afterLogin ? h('p', {}, 'Please sign in to continue.') : '', form);
}

// ---------------------------------------------------------------- checkout
const FIELD_IDS = { name: 'name', email: 'ck-email', address: 'address', country: 'country', terms: 'terms' };

function orderTotal(shipping) {
  const subtotal = cartTotal();
  const discount = state.promo ? subtotal * 0.1 : 0;
  return subtotal - discount + (shipping === 'express' ? 5 : 0);
}

function validate(d) {
  const problems = {};
  if (!d.name.trim()) problems.name = 'Full name is required';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) problems.email = 'Enter a valid email address';
  if (d.address.trim().length < 5) problems.address = 'Address is too short';
  if (!d.country) problems.country = 'Select a country';
  if (!d.terms) problems.terms = 'You must accept the terms';
  return problems;
}

function applyPromo(updateTotal) {
  const code = document.getElementById('promo').value.trim().toUpperCase();
  if (code !== 'BOOKS10') { alert('Invalid promo code'); return; }   // a native alert() dialog
  state.promo = true;
  toast('Promo applied: 10% off');
  updateTotal();
}

async function placeOrder(e, form, submit, orderError) {
  e.preventDefault();
  orderError.hidden = true;
  const data = {
    name: form.elements.name.value, email: form.elements.email.value, address: form.elements.address.value,
    country: form.elements.country.value, shipping: form.elements.shipping.value, terms: form.elements.terms.checked,
  };
  const problems = validate(data);
  let firstInvalid = null;
  for (const [field, id] of Object.entries(FIELD_IDS)) {
    const control = document.getElementById(id);
    const message = document.getElementById(`err-${id}`);
    if (problems[field]) {
      message.textContent = problems[field];
      message.hidden = false;
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', `err-${id}`);
      firstInvalid = firstInvalid || control;
    } else {
      message.hidden = true;
      control.removeAttribute('aria-invalid');
      control.removeAttribute('aria-describedby');
    }
  }
  if (firstInvalid) { firstInvalid.focus(); return; }

  submit.disabled = true;
  submit.textContent = 'Placing order…';
  try {
    const res = await fetch('/api/orders', { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({
      name: data.name, email: data.email, address: data.address, country: data.country,
      shipping: data.shipping, promo: state.promo, items: state.cart }) });
    if (res.status === 401) { state.user = null; renderUser(); state.afterLogin = '#/checkout'; location.hash = '#/login'; return; }
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { orderNumber } = await res.json();
    state.cart = [];
    state.promo = false;
    saveCart();
    location.hash = `#/done/${orderNumber}`;
  } catch {
    orderError.hidden = false;
  } finally {
    submit.disabled = false;
    submit.textContent = 'Place order';
  }
}

function renderCheckout() {
  if (!state.user) { state.afterLogin = '#/checkout'; location.hash = '#/login'; return; }
  $app.replaceChildren(h('h1', {}, 'Checkout'));
  withProducts(() => {
    if (state.cart.length === 0) {
      $app.append(h('p', {}, 'Your cart is empty.'), h('a', { href: '#/products' }, 'Browse books'));
      return;
    }
    const total = h('strong', { 'data-testid': 'order-total' });
    const updateTotal = () => { total.textContent = money(orderTotal(form.elements.shipping.value)); };
    const errorFor = (id) => h('p', { class: 'error', id: `err-${id}`, hidden: true });
    const row = (id, labelText, control) => h('div', { class: 'field' }, h('label', { for: id }, labelText), control, errorFor(id));
    const orderError = h('div', { role: 'alert', class: 'banner error', 'data-testid': 'order-error', hidden: true }, 'Something went wrong. Please try again.');
    const submit = h('button', { type: 'submit' }, 'Place order');

    const form = h('form', { novalidate: true, onsubmit: (e) => placeOrder(e, form, submit, orderError) },
      row('name', 'Full name', h('input', { id: 'name', name: 'name', type: 'text', autocomplete: 'name' })),
      row('ck-email', 'Email', h('input', { id: 'ck-email', name: 'email', type: 'text', autocomplete: 'email', value: state.user.email })),
      row('address', 'Address', h('textarea', { id: 'address', name: 'address', rows: '3' })),
      row('country', 'Country', h('select', { id: 'country', name: 'country' },
        h('option', { value: '' }, 'Select a country'), h('option', { value: 'HR' }, 'Croatia'),
        h('option', { value: 'DE' }, 'Germany'), h('option', { value: 'AT' }, 'Austria'), h('option', { value: 'OT' }, 'Other'))),
      h('fieldset', {},
        h('legend', {}, 'Shipping method'),
        h('label', {}, h('input', { type: 'radio', name: 'shipping', value: 'standard', checked: true, onchange: updateTotal }), ' Standard (free)'),
        h('label', {}, h('input', { type: 'radio', name: 'shipping', value: 'express', onchange: updateTotal }), ' Express (+€5.00)')),
      h('div', { class: 'field' },
        h('label', { for: 'promo' }, 'Promo code'),
        h('input', { id: 'promo', type: 'text' }),
        h('button', { type: 'button', onclick: () => applyPromo(updateTotal) }, 'Apply')),
      h('div', { class: 'field' },
        h('label', {}, h('input', { id: 'terms', name: 'terms', type: 'checkbox' }), ' I accept the terms and conditions'),
        errorFor('terms')),
      h('p', {}, 'Total: ', total),
      orderError,
      submit);
    updateTotal();
    $app.append(form);
  });
}

function renderDone(orderNumber) {
  $app.replaceChildren(
    h('h1', {}, 'Thank you for your order!'),
    h('p', {}, 'Your order number is ', h('strong', { 'data-testid': 'order-number' }, orderNumber)),
    h('a', { href: '#/products' }, 'Continue shopping'));
}

// ---------------------------------------------------------------- routing and start
function route() {
  const [, page, arg] = (location.hash || '#/products').split('/');
  if (page === 'cart') return renderCart();
  if (page === 'checkout') return renderCheckout();
  if (page === 'login') return renderLogin();
  if (page === 'done') return renderDone(arg || '');
  return renderProducts();
}

async function init() {
  try {
    const me = await (await fetch('/api/me')).json();
    if (me.email) state.user = me;
  } catch { /* not signed in */ }
  renderUser();
  saveCart();
  route();
}

window.addEventListener('hashchange', route);
document.getElementById('about-button').addEventListener('click', () => document.getElementById('about-dialog').showModal());
document.getElementById('about-close').addEventListener('click', () => document.getElementById('about-dialog').close());
init();
