
// Nile Roast on Cloudflare Workers — mirrors the Go backend API (backend/main.go).
// Frontend files are embedded as strings; all data lives in the STORE KV namespace.
const INDEX_HTML = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n<title>Nile Roast \u2014 Specialty Coffee, Roasted in Cairo</title>\n<link rel=\"stylesheet\" href=\"styles.css\">\n</head>\n<body>\n<header>\n  <div class=\"wrap head\">\n    <a class=\"logo\" href=\"/\">\u2615 Nile Roast</a>\n    <nav><a href=\"#shop\">Shop</a><a href=\"#how\">How it works</a><a href=\"dashboard.html\">Dashboard</a></nav>\n    <button id=\"cartBtn\" class=\"cart-btn\">\ud83d\uded2 Cart (<span id=\"cartCount\">0</span>)</button>\n  </div>\n</header>\n\n<section class=\"hero wrap\">\n  <div>\n    <p class=\"eyebrow\">Roasted in Cairo \u2022 Delivered across Egypt</p>\n    <h1>Specialty coffee,<br>roasted fresh every week.</h1>\n    <p class=\"lede\">Single-origin beans and house blends, priced and stocked live by our Go backend. No stale listings \u2014 what you see is what's in the roastery.</p>\n    <a class=\"btn\" href=\"#shop\">Shop the beans \u2193</a>\n    <p class=\"note\">Free delivery over EGP 600 \u2022 Demo checkout \u2014 test card 4242 4242 4242 4242</p>\n  </div>\n  <div class=\"hero-card\"><span class=\"big\">\u2615</span><p>Today's roast<br><strong id=\"heroRoast\">Loading\u2026</strong></p></div>\n</section>\n\n<main class=\"wrap\">\n  <section id=\"shop\">\n    <h2>Shop</h2>\n    <p class=\"muted\" id=\"status\">Loading products from the backend\u2026</p>\n    <div id=\"products\" class=\"grid\"></div>\n  </section>\n\n  <section id=\"how\">\n    <h2>How it works</h2>\n    <ol class=\"steps\">\n      <li><strong>Pick your beans</strong> \u2014 stock and prices come straight from the server.</li>\n      <li><strong>Check out</strong> \u2014 your order is created by the Go backend, which calculates the total.</li>\n      <li><strong>Pay</strong> \u2014 demo Stripe-style gateway. Use test card 4242 4242 4242 4242.</li>\n      <li><strong>We roast &amp; ship</strong> \u2014 track it in the dashboard.</li>\n    </ol>\n  </section>\n</main>\n\n<!-- Cart / checkout drawer -->\n<aside id=\"drawer\" class=\"drawer\" hidden>\n  <div class=\"drawer-head\"><h3>Your cart</h3><button id=\"closeDrawer\">\u2715</button></div>\n  <div id=\"cartItems\"></div>\n  <div id=\"checkout\">\n    <h3>Checkout</h3>\n    <input id=\"cName\" placeholder=\"Full name\" required>\n    <input id=\"cEmail\" type=\"email\" placeholder=\"Email\" required>\n    <input id=\"cPhone\" placeholder=\"Phone\" required>\n    <input id=\"cAddress\" placeholder=\"Delivery address \u2014 Cairo, Egypt\" required>\n    <button class=\"btn wide\" id=\"placeOrder\">Place order</button>\n    <div id=\"payBox\" hidden>\n      <h3>Payment</h3>\n      <p class=\"muted\">Order <span id=\"orderId\"></span> \u2022 Total <strong id=\"payTotal\"></strong></p>\n      <input id=\"cardNumber\" placeholder=\"4242 4242 4242 4242\" maxlength=\"19\">\n      <div class=\"row\"><input id=\"cardExp\" placeholder=\"MM / YY\"><input id=\"cardCvc\" placeholder=\"CVC\"></div>\n      <button class=\"btn wide\" id=\"payBtn\">Pay now</button>\n    </div>\n    <p id=\"msg\" class=\"msg\"></p>\n  </div>\n</aside>\n\n<footer><div class=\"wrap muted\">Nile Roast \u2014 demo store. Backend: Go. Frontend: HTML / CSS / JS only. All data via API.</div></footer>\n<script src=\"app.js\"></script>\n</body>\n</html>\n";
const STYLES_CSS = ":root{--bg:#faf6ef;--ink:#241a12;--accent:#b4551f;--card:#fff;--muted:#7a6a5c;--line:#e8ddd0}\n*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}\n.wrap{max-width:1080px;margin:0 auto;padding:0 20px}\nheader{background:#241a12;color:#fff;position:sticky;top:0;z-index:10}\n.head{display:flex;align-items:center;gap:24px;padding:14px 20px}\n.logo{color:#fff;text-decoration:none;font-weight:800;font-size:20px}\nnav a{color:#e8ddd0;text-decoration:none;margin-right:16px}\n.cart-btn{margin-left:auto;background:var(--accent);color:#fff;border:0;padding:10px 16px;border-radius:999px;cursor:pointer;font-weight:700}\n.hero{display:grid;grid-template-columns:1.4fr 1fr;gap:32px;padding:56px 20px;align-items:center}\n.eyebrow{letter-spacing:.12em;text-transform:uppercase;font-size:12px;color:var(--accent);font-weight:700}\nh1{font-size:44px;line-height:1.05;margin:12px 0}\n.lede{font-size:18px;color:#4a3d31}\n.btn{display:inline-block;background:var(--accent);color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;border:0;cursor:pointer}\n.btn.wide{width:100%;text-align:center}\n.note{font-size:13px;color:var(--muted)}\n.hero-card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:28px;text-align:center}\n.big{font-size:72px}\nh2{font-size:28px;margin:36px 0 8px}\n.muted{color:var(--muted)}\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px;margin-top:18px}\n.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}\n.card .emoji{font-size:40px}\n.card h3{margin:10px 0 4px}\n.price{font-weight:800;font-size:19px}\n.badge{display:inline-block;background:#f3e7d8;color:#7a4a1f;font-size:11px;padding:3px 8px;border-radius:999px;margin:2px 4px 2px 0}\n.card button{margin-top:12px;width:100%;padding:10px;border-radius:999px;border:1px solid var(--accent);background:#fff;color:var(--accent);font-weight:700;cursor:pointer}\n.card button:disabled{opacity:.45;cursor:not-allowed}\n.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;list-style:none;padding:0}\n.steps li{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}\n.drawer{position:fixed;right:0;top:0;bottom:0;width:min(420px,100%);background:#fff;box-shadow:-8px 0 30px rgba(0,0,0,.2);padding:20px;overflow:auto;z-index:20}\n.drawer-head{display:flex;justify-content:space-between;align-items:center}\n.drawer input{width:100%;padding:11px;margin:6px 0;border:1px solid var(--line);border-radius:10px;font-size:15px}\n.row{display:flex;gap:10px}\n.msg{font-weight:600}\nfooter{padding:32px 0 48px}\ntable{width:100%;border-collapse:collapse;background:#fff}\nth,td{padding:10px;border-bottom:1px solid var(--line);text-align:left;font-size:14px}\nselect,input[type=text]{padding:9px;border:1px solid var(--line);border-radius:8px}\n.stat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:14px;margin:18px 0}\n.stat{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px}\n.stat b{font-size:26px;display:block}\n@media(max-width:700px){.hero{grid-template-columns:1fr}h1{font-size:34px}}\n";
const APP_JS = "// Nile Roast frontend \u2014 HTML/CSS/JS only.\n// NO product, price or order data is hardcoded here. Everything comes from /api/*.\nconst API = ''; // same origin as the Go backend\nlet products = [];\nlet cart = JSON.parse(localStorage.getItem('nr-cart') || '[]'); // cart holds only product IDs + qty\nlet currentOrder = null, currentIntent = null;\n\nconst $ = s => document.querySelector(s);\nconst egp = n => 'EGP ' + Number(n).toFixed(0);\n\nasync function api(path, opts) {\n  const r = await fetch(API + path, opts);\n  const data = await r.json().catch(() => ({}));\n  if (!r.ok) throw new Error(data.error || ('Request failed: ' + r.status));\n  return data;\n}\n\nasync function loadProducts() {\n  try {\n    const data = await api('/api/products');\n    products = data.products || [];\n    $('#status').textContent = products.length + ' coffees \u2014 live from the backend (' + (data.currency || 'EGP') + ')';\n    if (products[0]) $('#heroRoast').textContent = products[0].name + ' \u2014 ' + egp(products[0].price);\n    $('#products').innerHTML = products.map(p => `\n      <article class=\"card\">\n        <div class=\"emoji\">${p.image_emoji || '\u2615'}</div>\n        <h3>${p.name}</h3>\n        <p class=\"muted\">${p.origin} \u2022 ${p.roast} roast \u2022 ${p.grams}g</p>\n        <p>${p.description}</p>\n        <p>${(p.badges || []).map(b => `<span class=\"badge\">${b}</span>`).join('')}</p>\n        <p class=\"price\">${egp(p.price)} <span class=\"muted\">\u2022 ${p.stock} in stock</span></p>\n        <button ${p.stock < 1 ? 'disabled' : ''} onclick=\"addToCart('${p.id}')\">\n          ${p.stock < 1 ? 'Sold out' : 'Add to cart'}\n        </button>\n      </article>`).join('');\n  } catch (e) {\n    $('#status').textContent = 'Could not reach the backend: ' + e.message + ' \u2014 is the Go server running?';\n  }\n}\n\nfunction saveCart() { localStorage.setItem('nr-cart', JSON.stringify(cart)); renderCart(); }\nfunction addToCart(id) {\n  const line = cart.find(c => c.product_id === id);\n  if (line) line.qty++; else cart.push({ product_id: id, qty: 1 });\n  saveCart(); openDrawer();\n}\nfunction renderCart() {\n  $('#cartCount').textContent = cart.reduce((s, c) => s + c.qty, 0);\n  if (!cart.length) { $('#cartItems').innerHTML = '<p class=\"muted\">Your cart is empty.</p>'; return; }\n  let total = 0;\n  $('#cartItems').innerHTML = cart.map(c => {\n    const p = products.find(x => x.id === c.product_id);\n    if (!p) return '';\n    total += p.price * c.qty;\n    return `<p><strong>${p.name}</strong> \u00d7 ${c.qty} \u2014 ${egp(p.price * c.qty)}\n      <button onclick=\"changeQty('${p.id}',1)\">+</button>\n      <button onclick=\"changeQty('${p.id}',-1)\">\u2212</button></p>`;\n  }).join('') + `<p><strong>Subtotal: ${egp(total)}</strong> <span class=\"muted\">(delivery calculated by the server)</span></p>`;\n}\nfunction changeQty(id, d) {\n  const line = cart.find(c => c.product_id === id);\n  if (!line) return;\n  line.qty += d;\n  if (line.qty < 1) cart = cart.filter(c => c.product_id !== id);\n  saveCart();\n}\nfunction openDrawer() { $('#drawer').hidden = false; renderCart(); }\n$('#cartBtn').onclick = openDrawer;\n$('#closeDrawer').onclick = () => $('#drawer').hidden = true;\n\n$('#placeOrder').onclick = async () => {\n  const msg = $('#msg'); msg.textContent = '';\n  try {\n    if (!cart.length) throw new Error('Your cart is empty.');\n    const customer = { name: $('#cName').value.trim(), email: $('#cEmail').value.trim(), phone: $('#cPhone').value.trim(), address: $('#cAddress').value.trim() };\n    if (!customer.name || !customer.email) throw new Error('Name and email are required.');\n    const { order } = await api('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customer, items: cart }) });\n    currentOrder = order;\n    const pay = await api('/api/payments/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: order.id }) });\n    currentIntent = pay.payment_intent;\n    $('#orderId').textContent = order.id;\n    $('#payTotal').textContent = egp(order.total) + ' (incl. ' + egp(order.delivery_fee) + ' delivery)';\n    $('#payBox').hidden = false;\n    msg.textContent = 'Order created. Now pay with the test card below.';\n  } catch (e) { msg.textContent = '\u26a0\ufe0f ' + e.message; }\n};\n\n$('#payBtn').onclick = async () => {\n  const msg = $('#msg');\n  try {\n    const res = await api('/api/payments/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' },\n      body: JSON.stringify({ payment_intent_id: currentIntent.id, card_number: $('#cardNumber').value }) });\n    if (res.status === 'succeeded') {\n      msg.textContent = '\u2705 Payment succeeded! Order ' + currentOrder.id + ' is confirmed. Thank you, ' + currentOrder.customer_name + '!';\n      cart = []; saveCart(); $('#payBox').hidden = true;\n    }\n  } catch (e) { msg.textContent = '\u26a0\ufe0f Payment failed: ' + e.message; }\n};\n\nloadProducts(); renderCart();\n";
const DASH_HTML = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n<title>Dashboard \u2014 Nile Roast</title>\n<link rel=\"stylesheet\" href=\"styles.css\">\n</head>\n<body>\n<header><div class=\"wrap head\"><a class=\"logo\" href=\"/\">\u2615 Nile Roast</a><nav><a href=\"/\">Store</a><a href=\"dashboard.html\">Dashboard</a></nav></div></header>\n<main class=\"wrap\">\n  <h1>Dashboard</h1>\n  <p class=\"muted\">Orders &amp; customers, live from the Go backend. Admin key required.</p>\n  <p><input type=\"text\" id=\"adminKey\" placeholder=\"Admin key (demo: admin123)\" value=\"admin123\" style=\"width:260px\"> <button class=\"btn\" id=\"loadBtn\">Load dashboard</button></p>\n  <p id=\"dashMsg\" class=\"msg\"></p>\n  <div id=\"stats\" class=\"stat-grid\"></div>\n  <h2>New orders</h2>\n  <div style=\"overflow:auto\"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th><th>Change</th></tr></thead><tbody id=\"orders\"></tbody></table></div>\n  <h2>Customers</h2>\n  <div style=\"overflow:auto\"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total spent</th></tr></thead><tbody id=\"customers\"></tbody></table></div>\n</main>\n<script src=\"dashboard.js\"></script>\n</body>\n</html>\n";
const DASH_JS = "// Dashboard \u2014 fetches everything from the Go backend. No data is hardcoded.\nconst $ = s => document.querySelector(s);\nconst egp = n => 'EGP ' + Number(n || 0).toFixed(0);\nconst key = () => $('#adminKey').value.trim();\nconst headers = () => ({ 'X-Admin-Key': key() });\n\nasync function api(path, opts = {}) {\n  opts.headers = { ...(opts.headers || {}), ...headers() };\n  const r = await fetch(path, opts);\n  const data = await r.json().catch(() => ({}));\n  if (!r.ok) throw new Error(data.error || ('Request failed: ' + r.status));\n  return data;\n}\n\nasync function load() {\n  const msg = $('#dashMsg'); msg.textContent = 'Loading\u2026';\n  try {\n    const stats = await api('/api/stats');\n    $('#stats').innerHTML = [\n      ['Revenue (paid)', egp(stats.revenue)], ['Total orders', stats.orders],\n      ['Paid orders', stats.paid_orders], ['Pending', stats.pending_orders],\n      ['Customers', stats.customers], ['Products', stats.products],\n    ].map(([l, v]) => `<div class=\"stat\"><span class=\"muted\">${l}</span><b>${v}</b></div>`).join('');\n\n    const { orders } = await api('/api/orders');\n    $('#orders').innerHTML = orders.map(o => `<tr>\n      <td>${o.id}<br><span class=\"muted\">${new Date(o.created_at).toLocaleString()}</span></td>\n      <td>${o.customer_name}<br><span class=\"muted\">${o.customer_email}</span></td>\n      <td>${o.items.map(i => i.name + ' \u00d7 ' + i.qty).join('<br>')}</td>\n      <td>${egp(o.total)}</td><td>${o.payment_status}</td><td><strong>${o.status}</strong></td>\n      <td><select onchange=\"setStatus('${o.id}', this.value)\">\n        ${['pending','confirmed','preparing','shipped','delivered','cancelled'].map(s => `<option ${s===o.status?'selected':''}>${s}</option>`).join('')}\n      </select></td></tr>`).join('') || '<tr><td colspan=\"7\">No orders yet \u2014 place one in the store.</td></tr>';\n\n    const { customers } = await api('/api/customers');\n    $('#customers').innerHTML = customers.map(c => `<tr><td>${c.name}</td><td>${c.email}</td><td>${c.phone || ''}</td><td>${c.orders}</td><td>${egp(c.total_spent)}</td></tr>`).join('') || '<tr><td colspan=\"5\">No customers yet.</td></tr>';\n    msg.textContent = 'Loaded at ' + new Date().toLocaleTimeString();\n  } catch (e) { msg.textContent = '\u26a0\ufe0f ' + e.message; }\n}\nasync function setStatus(id, status) {\n  try { await api('/api/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); load(); }\n  catch (e) { $('#dashMsg').textContent = '\u26a0\ufe0f ' + e.message; }\n}\n$('#loadBtn').onclick = load;\nload();\n";

const ADMIN_KEY = "admin123"; // change via a Worker secret in production
const STORE_KEY = "store";

function seed() {
  return { products: [
    {id:"p-ethiopia",name:"Ethiopia Yirgacheffe",origin:"Ethiopia",roast:"Light",description:"Floral, bergamot and apricot. Washed, single origin.",price:320,currency:"EGP",grams:250,stock:42,image_emoji:"\u{1f338}",badges:["Single Origin","Bestseller"]},
    {id:"p-colombia",name:"Colombia Huila Pink Bourbon",origin:"Colombia",roast:"Medium",description:"Red apple, panela and cocoa. Smooth everyday cup.",price:290,currency:"EGP",grams:250,stock:58,image_emoji:"\ud83c\udf4e",badges:["Single Origin"]},
    {id:"p-kenya",name:"Kenya AA Nyeri",origin:"Kenya",roast:"Medium-Light",description:"Blackcurrant, grapefruit and a juicy finish.",price:360,currency:"EGP",grams:250,stock:31,image_emoji:"\ud83e\uded0",badges:["Limited"]},
    {id:"p-brazil",name:"Brazil Cerrado",origin:"Brazil",roast:"Medium-Dark",description:"Hazelnut, chocolate and low acidity. Great for milk.",price:240,currency:"EGP",grams:250,stock:76,image_emoji:"\ud83c\udf30",badges:["Espresso"]},
    {id:"p-guatemala",name:"Guatemala Antigua",origin:"Guatemala",roast:"Medium",description:"Cocoa, orange zest and a smoky sweetness.",price:300,currency:"EGP",grams:250,stock:27,image_emoji:"\ud83c\udf4a",badges:["Single Origin"]},
    {id:"p-espresso",name:"Nile Espresso Blend",origin:"House Blend",roast:"Dark",description:"Brazil + Ethiopia. Thick crema, dark chocolate, caramel.",price:260,currency:"EGP",grams:500,stock:64,image_emoji:"\u2615",badges:["House Blend","Bestseller"]},
    {id:"p-decaf",name:"Decaf Colombia Sugarcane",origin:"Colombia",roast:"Medium",description:"All the flavour, no caffeine. Caramel and red fruit.",price:280,currency:"EGP",grams:250,stock:35,image_emoji:"\ud83c\udf19",badges:["Decaf"]},
    {id:"p-coldbrew",name:"Cold Brew Kit",origin:"House Blend",roast:"Medium",description:"1kg coarse-ground blend + reusable filter bag.",price:420,currency:"EGP",grams:1000,stock:19,image_emoji:"\ud83e\uddca",badges:["Kit"]}
  ], orders: [], customers: [], intents: [] };
}

const nid = (p) => p + "_" + crypto.randomUUID().replace(/-/g, "").slice(0, 12);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, X-Admin-Key", "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS" } });
const text = (body, type) => new Response(body, { headers: { "Content-Type": type } });
const isAdmin = (req, url) => req.headers.get("X-Admin-Key") === ADMIN_KEY || url.searchParams.get("key") === ADMIN_KEY;

async function loadStore(env) {
  const raw = await env.STORE.get(STORE_KEY);
  if (!raw) { const s = seed(); await env.STORE.put(STORE_KEY, JSON.stringify(s)); return s; }
  try { const s = JSON.parse(raw); if (!s.products || !s.products.length) return seed(); return s; } catch { return seed(); }
}
const saveStore = (env, s) => env.STORE.put(STORE_KEY, JSON.stringify(s));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (req.method === "OPTIONS") return json({ ok: true });

    // --- static frontend (no data embedded beyond the page shell) ---
    if (path === "/" || path === "/index.html") return text(INDEX_HTML, "text/html");
    if (path === "/styles.css") return text(STYLES_CSS, "text/css");
    if (path === "/app.js") return text(APP_JS, "application/javascript");
    if (path === "/dashboard.html") return text(DASH_HTML, "text/html");
    if (path === "/dashboard.js") return text(DASH_JS, "application/javascript");

    // --- API ---
    if (path === "/api/health") return json({ ok: true, service: "nile-roast-worker", time: new Date().toISOString() });

    if (path === "/api/products" && req.method === "GET") {
      const s = await loadStore(env);
      return json({ products: s.products, currency: "EGP" });
    }

    if (path === "/api/orders") {
      const s = await loadStore(env);
      if (req.method === "GET") {
        if (!isAdmin(req, url)) return json({ error: "admin key required" }, 401);
        const orders = [...s.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return json({ orders });
      }
      if (req.method === "POST") {
        const body = await req.json().catch(() => null);
        if (!body || !body.customer || !body.customer.name || !body.customer.email || !body.items || !body.items.length)
          return json({ error: "name, email and at least one item are required" }, 400);
        const items = []; let subtotal = 0;
        for (const it of body.items) {
          const p = s.products.find(x => x.id === it.product_id);
          if (!p) return json({ error: "unknown product: " + it.product_id }, 400);
          if (!it.qty || it.qty < 1) return json({ error: "qty must be >= 1" }, 400);
          if (p.stock < it.qty) return json({ error: "not enough stock for " + p.name }, 400);
          const line = p.price * it.qty;
          items.push({ product_id: p.id, name: p.name, qty: it.qty, unit_price: p.price, line_total: line });
          subtotal += line;
        }
        const delivery = subtotal >= 600 ? 0 : 25;
        let cust = s.customers.find(c => c.email.toLowerCase() === body.customer.email.toLowerCase());
        if (!cust) { cust = { id: nid("cus"), name: body.customer.name, email: body.customer.email, phone: body.customer.phone || "", address: body.customer.address || "", orders: 0, total_spent: 0, created_at: new Date().toISOString() }; s.customers.push(cust); }
        else { cust.name = body.customer.name; cust.phone = body.customer.phone || cust.phone; cust.address = body.customer.address || cust.address; }
        const order = { id: nid("ord"), customer_id: cust.id, customer_name: cust.name, customer_email: cust.email, items, subtotal, delivery_fee: delivery, total: subtotal + delivery, currency: "EGP", status: "pending", payment_status: "unpaid", created_at: new Date().toISOString() };
        for (const it of items) s.products.find(p => p.id === it.product_id).stock -= it.qty;
        s.orders.push(order);
        await saveStore(env, s);
        return json({ order }, 201);
      }
      return json({ error: "method not allowed" }, 405);
    }

    if (path.startsWith("/api/orders/")) {
      const s = await loadStore(env);
      if (!isAdmin(req, url)) return json({ error: "admin key required" }, 401);
      const id = path.slice("/api/orders/".length);
      const o = s.orders.find(x => x.id === id);
      if (!o) return json({ error: "order not found" }, 404);
      if (req.method === "PATCH") {
        const body = await req.json().catch(() => ({}));
        const valid = ["pending","paid","confirmed","preparing","shipped","delivered","cancelled"];
        if (!valid.includes(body.status)) return json({ error: "invalid status" }, 400);
        o.status = body.status;
        await saveStore(env, s);
      }
      return json({ order: o });
    }

    if (path === "/api/customers" && req.method === "GET") {
      if (!isAdmin(req, url)) return json({ error: "admin key required" }, 401);
      const s = await loadStore(env);
      for (const c of s.customers) {
        let total = 0, n = 0;
        for (const o of s.orders) if (o.customer_id === c.id && o.payment_status === "paid") { total += o.total; n++; }
        c.total_spent = total; c.orders = n;
      }
      return json({ customers: s.customers });
    }

    if (path === "/api/stats" && req.method === "GET") {
      if (!isAdmin(req, url)) return json({ error: "admin key required" }, 401);
      const s = await loadStore(env);
      let revenue = 0, paid = 0, pending = 0;
      for (const o of s.orders) { if (o.payment_status === "paid") { revenue += o.total; paid++; } else pending++; }
      return json({ revenue, orders: s.orders.length, paid_orders: paid, pending_orders: pending, customers: s.customers.length, products: s.products.length, currency: "EGP" });
    }

    if (path === "/api/payments/create" && req.method === "POST") {
      const s = await loadStore(env);
      const body = await req.json().catch(() => ({}));
      const o = s.orders.find(x => x.id === body.order_id);
      if (!o) return json({ error: "order not found" }, 404);
      const pi = { id: nid("pi"), order_id: o.id, amount: o.total, currency: "EGP", status: "requires_payment", created_at: new Date().toISOString() };
      o.payment_intent = pi.id;
      s.intents.push(pi);
      await saveStore(env, s);
      return json({ payment_intent: pi, client_secret: pi.id + "_secret_demo", gateway: "demo-stripe-test", test_card: "4242 4242 4242 4242", note: "Demo mode — no real money moves. Set STRIPE_SECRET_KEY to go live." }, 201);
    }

    if (path === "/api/payments/confirm" && req.method === "POST") {
      const s = await loadStore(env);
      const body = await req.json().catch(() => ({}));
      const card = String(body.card_number || "").replace(/[\s-]/g, "");
      if (card.length !== 16) return json({ error: "card number must be 16 digits (demo: 4242 4242 4242 4242)" }, 402);
      const pi = s.intents.find(x => x.id === body.payment_intent_id);
      if (!pi) return json({ error: "payment intent not found" }, 404);
      if (card !== "4242424242424242") { pi.status = "failed"; await saveStore(env, s); return json({ error: "card declined in demo mode — use test card 4242 4242 4242 4242" }, 402); }
      pi.status = "succeeded";
      const o = s.orders.find(x => x.id === pi.order_id);
      if (o) { o.payment_status = "paid"; o.status = "confirmed"; }
      await saveStore(env, s);
      return json({ payment_intent: pi, status: "succeeded" });
    }

    return json({ error: "not found" }, 404);
  }
};
