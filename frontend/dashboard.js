// Dashboard — fetches everything from the Go backend. No data is hardcoded.
const $ = s => document.querySelector(s);
const egp = n => 'EGP ' + Number(n || 0).toFixed(0);
const key = () => $('#adminKey').value.trim();
const headers = () => ({ 'X-Admin-Key': key() });

async function api(path, opts = {}) {
  opts.headers = { ...(opts.headers || {}), ...headers() };
  const r = await fetch(path, opts);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('Request failed: ' + r.status));
  return data;
}

async function load() {
  const msg = $('#dashMsg'); msg.textContent = 'Loading…';
  try {
    const stats = await api('/api/stats');
    $('#stats').innerHTML = [
      ['Revenue (paid)', egp(stats.revenue)], ['Total orders', stats.orders],
      ['Paid orders', stats.paid_orders], ['Pending', stats.pending_orders],
      ['Customers', stats.customers], ['Products', stats.products],
    ].map(([l, v]) => `<div class="stat"><span class="muted">${l}</span><b>${v}</b></div>`).join('');

    const { orders } = await api('/api/orders');
    $('#orders').innerHTML = orders.map(o => `<tr>
      <td>${o.id}<br><span class="muted">${new Date(o.created_at).toLocaleString()}</span></td>
      <td>${o.customer_name}<br><span class="muted">${o.customer_email}</span></td>
      <td>${o.items.map(i => i.name + ' × ' + i.qty).join('<br>')}</td>
      <td>${egp(o.total)}</td><td>${o.payment_status}</td><td><strong>${o.status}</strong></td>
      <td><select onchange="setStatus('${o.id}', this.value)">
        ${['pending','confirmed','preparing','shipped','delivered','cancelled'].map(s => `<option ${s===o.status?'selected':''}>${s}</option>`).join('')}
      </select></td></tr>`).join('') || '<tr><td colspan="7">No orders yet — place one in the store.</td></tr>';

    const { customers } = await api('/api/customers');
    $('#customers').innerHTML = customers.map(c => `<tr><td>${c.name}</td><td>${c.email}</td><td>${c.phone || ''}</td><td>${c.orders}</td><td>${egp(c.total_spent)}</td></tr>`).join('') || '<tr><td colspan="5">No customers yet.</td></tr>';
    msg.textContent = 'Loaded at ' + new Date().toLocaleTimeString();
  } catch (e) { msg.textContent = '⚠️ ' + e.message; }
}
async function setStatus(id, status) {
  try { await api('/api/orders/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); load(); }
  catch (e) { $('#dashMsg').textContent = '⚠️ ' + e.message; }
}
$('#loadBtn').onclick = load;
load();
