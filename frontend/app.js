// Nile Roast frontend — HTML/CSS/JS only.
// NO product, price or order data is hardcoded here. Everything comes from /api/*.
const API = ''; // same origin as the Go backend
let products = [];
let cart = JSON.parse(localStorage.getItem('nr-cart') || '[]'); // cart holds only product IDs + qty
let currentOrder = null, currentIntent = null;

const $ = s => document.querySelector(s);
const egp = n => 'EGP ' + Number(n).toFixed(0);

async function api(path, opts) {
  const r = await fetch(API + path, opts);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('Request failed: ' + r.status));
  return data;
}

async function loadProducts() {
  try {
    const data = await api('/api/products');
    products = data.products || [];
    $('#status').textContent = products.length + ' coffees — live from the backend (' + (data.currency || 'EGP') + ')';
    if (products[0]) $('#heroRoast').textContent = products[0].name + ' — ' + egp(products[0].price);
    $('#products').innerHTML = products.map(p => `
      <article class="card">
        <div class="emoji">${p.image_emoji || '☕'}</div>
        <h3>${p.name}</h3>
        <p class="muted">${p.origin} • ${p.roast} roast • ${p.grams}g</p>
        <p>${p.description}</p>
        <p>${(p.badges || []).map(b => `<span class="badge">${b}</span>`).join('')}</p>
        <p class="price">${egp(p.price)} <span class="muted">• ${p.stock} in stock</span></p>
        <button ${p.stock < 1 ? 'disabled' : ''} onclick="addToCart('${p.id}')">
          ${p.stock < 1 ? 'Sold out' : 'Add to cart'}
        </button>
      </article>`).join('');
  } catch (e) {
    $('#status').textContent = 'Could not reach the backend: ' + e.message + ' — is the Go server running?';
  }
}

function saveCart() { localStorage.setItem('nr-cart', JSON.stringify(cart)); renderCart(); }
function addToCart(id) {
  const line = cart.find(c => c.product_id === id);
  if (line) line.qty++; else cart.push({ product_id: id, qty: 1 });
  saveCart(); openDrawer();
}
function renderCart() {
  $('#cartCount').textContent = cart.reduce((s, c) => s + c.qty, 0);
  if (!cart.length) { $('#cartItems').innerHTML = '<p class="muted">Your cart is empty.</p>'; return; }
  let total = 0;
  $('#cartItems').innerHTML = cart.map(c => {
    const p = products.find(x => x.id === c.product_id);
    if (!p) return '';
    total += p.price * c.qty;
    return `<p><strong>${p.name}</strong> × ${c.qty} — ${egp(p.price * c.qty)}
      <button onclick="changeQty('${p.id}',1)">+</button>
      <button onclick="changeQty('${p.id}',-1)">−</button></p>`;
  }).join('') + `<p><strong>Subtotal: ${egp(total)}</strong> <span class="muted">(delivery calculated by the server)</span></p>`;
}
function changeQty(id, d) {
  const line = cart.find(c => c.product_id === id);
  if (!line) return;
  line.qty += d;
  if (line.qty < 1) cart = cart.filter(c => c.product_id !== id);
  saveCart();
}
function openDrawer() { $('#drawer').hidden = false; renderCart(); }
$('#cartBtn').onclick = openDrawer;
$('#closeDrawer').onclick = () => $('#drawer').hidden = true;

$('#placeOrder').onclick = async () => {
  const msg = $('#msg'); msg.textContent = '';
  try {
    if (!cart.length) throw new Error('Your cart is empty.');
    const customer = { name: $('#cName').value.trim(), email: $('#cEmail').value.trim(), phone: $('#cPhone').value.trim(), address: $('#cAddress').value.trim() };
    if (!customer.name || !customer.email) throw new Error('Name and email are required.');
    const { order } = await api('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer, items: cart }) });
    currentOrder = order;
    const pay = await api('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: order.id }) });
    currentIntent = pay.payment_intent;
    $('#orderId').textContent = order.id;
    $('#payTotal').textContent = egp(order.total) + ' (incl. ' + egp(order.delivery_fee) + ' delivery)';
    $('#payBox').hidden = false;
    msg.textContent = 'Order created. Now pay with the test card below.';
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
};

$('#payBtn').onclick = async () => {
  const msg = $('#msg');
  try {
    const res = await api('/api/payments/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payment_intent_id: currentIntent.id, card_number: $('#cardNumber').value }) });
    if (res.status === 'succeeded') {
      msg.textContent = '✅ Payment succeeded! Order ' + currentOrder.id + ' is confirmed. Thank you, ' + currentOrder.customer_name + '!';
      cart = []; saveCart(); $('#payBox').hidden = true;
    }
  } catch (e) { msg.textContent = '⚠️ Payment failed: ' + e.message; }
};

loadProducts(); renderCart();
