function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Order database is not configured.');
  return { url: url.replace(/\/$/, ''), key };
}

async function dbRequest(path, options = {}) {
  const { url, key } = config();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!response.ok) {
    console.error('Order database request failed', response.status, data?.message || response.statusText);
    throw new Error('Order storage is temporarily unavailable.');
  }
  return data;
}

async function insertOrder(order) {
  const inserted = await dbRequest('orders?on_conflict=client_request_id&select=*', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify(order),
  });
  if (inserted?.[0]) return { order: inserted[0], created: true };
  const existing = await dbRequest(`orders?client_request_id=eq.${encodeURIComponent(order.client_request_id)}&select=*`);
  if (existing?.[0]) return { order: existing[0], created: false };
  throw new Error('Could not save the order. Please try again.');
}

async function insertShippingQuote(quote) {
  const rows = await dbRequest('shipping_quotes?select=*', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(quote),
  });
  if (!rows?.[0]) throw new Error('Could not save the delivery quote. Please request the rates again.');
  return rows[0];
}

async function getShippingQuote(id) {
  const rows = await dbRequest(`shipping_quotes?id=eq.${encodeURIComponent(id)}&select=*`);
  return rows?.[0] || null;
}

async function getOrderById(id) {
  const rows = await dbRequest(`orders?id=eq.${encodeURIComponent(id)}&select=*`);
  return rows?.[0] || null;
}

async function getOrderByReference(reference) {
  const rows = await dbRequest(`orders?paystack_reference=eq.${encodeURIComponent(reference)}&select=*`);
  return rows?.[0] || null;
}

async function updateOrder(id, values, extraFilter = '') {
  const rows = await dbRequest(`orders?id=eq.${encodeURIComponent(id)}${extraFilter}&select=*`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ ...values, updated_at: new Date().toISOString() }),
  });
  return rows?.[0] || null;
}

async function markOrderPaid(order, paidAt) {
  return updateOrder(order.id, {
    payment_status: 'paid', status: 'processing', paid_at: paidAt,
    shipping_status: order.shipping_provider === 'shipbubble' ? 'awaiting_booking' : 'not_required',
  }, '&payment_status=neq.paid');
}

async function listOrders() {
  return dbRequest('orders?select=id,order_number,status,payment_status,created_at,customer,items,product_subtotal,has_quote_items,delivery_fee,total_amount,paystack_reference,payment_url,tracking_details,shipping_provider,shipping_option,shipping_status,shipping_error,shipbubble_order_id,courier_name,tracking_code,tracking_url,delivery_eta&order=created_at.desc&limit=100');
}

module.exports = { insertOrder, insertShippingQuote, getShippingQuote, getOrderById, getOrderByReference, updateOrder, markOrderPaid, listOrders };
