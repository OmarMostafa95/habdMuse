#!/usr/bin/env python3
"""Generate cloudflare/worker.js: the Nile Roast shop as a Cloudflare Worker.

The Worker serves the same HTML/CSS/JS frontend and the same /api/* contract
as the Go backend, with orders/customers stored in a KV namespace (STORE).
This is the Cloudflare-hosted version — Cloudflare Workers cannot run Go,
so the Go code stays the canonical backend (see ../backend/main.go and the
README); this Worker mirrors its API exactly.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FE = ROOT / "frontend"

def js_str(path):
    return json.dumps((FE / path).read_text(encoding="utf-8"))

worker = r"""
// Nile Roast on Cloudflare Workers — mirrors the Go backend API (backend/main.go).
// Frontend files are embedded as strings; all data lives in the STORE KV namespace.
const INDEX_HTML = __INDEX__;
const STYLES_CSS = __STYLES__;
const APP_JS = __APP__;
const DASH_HTML = __DASH__;
const DASH_JS = __DASHJS__;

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
"""

worker = worker.replace("__INDEX__", js_str("index.html"))
worker = worker.replace("__STYLES__", js_str("styles.css"))
worker = worker.replace("__APP__", js_str("app.js"))
worker = worker.replace("__DASH__", js_str("dashboard.html"))
worker = worker.replace("__DASHJS__", js_str("dashboard.js"))

out = ROOT / "cloudflare" / "worker.js"
out.parent.mkdir(exist_ok=True)
out.write_text(worker, encoding="utf-8")
print("wrote", out, len(worker), "bytes")
