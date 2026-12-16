const crypto = require('node:crypto');
const { buildLineItems } = require('../lib/catalog');
const { getShippingQuote, insertOrder, getOrderById, updateOrder } = require('../lib/db');
const { initializePayment } = require('../lib/paystack');
const { sendJson, onlyMethod, isAllowedRequestOrigin, siteUrlForRequest } = require('../lib/http');

function clean(value, maxLength) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength) : '';
}

function customerDetails(source) {
  return {
    name: clean(source?.name, 100),
    email: clean(source?.email, 254).toLowerCase(),
    phone: clean(source?.phone, 30),
    address: clean(source?.address, 300),
    city: clean(source?.city, 100),
    state: clean(source?.state, 100),
    deliveryNote: clean(source?.deliveryNote, 300),
  };
}

function customerKey(customer) {
  return JSON.stringify([customer.name, customer.email, customer.phone, customer.address, customer.city, customer.state, customer.deliveryNote]);
}

function itemsKey(items) {
  return JSON.stringify(items.map((item) => [item.productId, item.size, item.quantity, item.unitPrice, item.lineTotal]));
}

function validUuid(value) {
  return /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(String(value || ''));
}

module.exports = async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return sendJson(res, 400, { error: 'Invalid order request.' }); }

  const requiredSettings = ['SITE_URL', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'PAYSTACK_SECRET_KEY', 'PAYSTACK_WEBHOOK_SECRET', 'SHIPBUBBLE_API_KEY', 'SHIPBUBBLE_SENDER_ADDRESS_CODE'];
  if (requiredSettings.some((name) => !process.env[name])) return sendJson(res, 503, { error: 'Checkout is still being set up. Please try again later.' });
  if (!isAllowedRequestOrigin(req)) return sendJson(res, 403, { error: 'We couldn’t verify this order request. Refresh checkout and try again.' });
  const siteUrl = siteUrlForRequest(req);
  if (!siteUrl) return sendJson(res, 503, { error: 'The site URL is not configured.' });
  if (clean(body.website, 200)) return sendJson(res, 400, { error: 'Unable to process this request.' });

  const customer = customerDetails(body.customer);
  if (customer.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)
    || !/^[+()\d\s-]{7,30}$/.test(customer.phone)
    || customer.address.length < 5 || !customer.city || !customer.state) {
    return sendJson(res, 400, { error: 'Enter valid contact details and a full delivery address.' });
  }

  const requestId = String(body.requestId || '');
  const quoteId = String(body.quoteId || '');
  const rateId = String(body.rateId || '');
  if (!validUuid(requestId) || !validUuid(quoteId) || !/^\d{1,4}$/.test(rateId)) {
    return sendJson(res, 400, { error: 'Refresh the delivery options and try again.' });
  }

  let built;
  try { built = buildLineItems(body.items); }
  catch (error) { return sendJson(res, 400, { error: error.message }); }

  try {
    const quote = await getShippingQuote(quoteId);
    if (!quote || quote.client_request_id !== requestId || Date.parse(quote.expires_at) <= Date.now()) {
      return sendJson(res, 409, { error: 'These delivery prices have expired. Refresh the delivery options and try again.' });
    }
    if (customerKey(customer) !== customerKey(quote.customer) || itemsKey(built.lines) !== itemsKey(quote.items)
      || built.subtotal !== Number(quote.product_subtotal)) {
      return sendJson(res, 409, { error: 'Your basket or delivery address changed. Refresh the delivery options to see the correct total.' });
    }

    const rate = Array.isArray(quote.rates) ? quote.rates.find((item) => item.id === rateId) : null;
    if (!rate || !Number.isSafeInteger(Number(rate.fee)) || Number(rate.fee) < 0) {
      return sendJson(res, 400, { error: 'Choose one of the available delivery options.' });
    }
    const total = built.subtotal + Number(rate.fee);
    if (!Number.isSafeInteger(total) || total < 1 || total > 1000000000) {
      return sendJson(res, 400, { error: 'The order total is over the online checkout limit. Contact MIDDEY for assistance.' });
    }

    const orderNumber = `MID-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const initialOrder = {
      client_request_id: requestId,
      order_number: orderNumber,
      customer,
      items: built.lines,
      product_subtotal: built.subtotal,
      has_quote_items: false,
      delivery_fee: Number(rate.fee),
      total_amount: total,
      status: 'awaiting_payment',
      payment_status: 'not_started',
      shipping_quote_id: quote.id,
      shipping_provider: 'shipbubble',
      shipbubble_request_token: quote.request_token,
      shipping_option: rate,
      shipping_status: 'awaiting_payment',
    };
    const saved = await insertOrder(initialOrder);
    let order = saved.order;
    if (!saved.created) {
      if (order.payment_status === 'paid') return sendJson(res, 409, { error: `Order ${order.order_number} is already paid.` });
      if (order.shipping_quote_id !== quote.id || order.total_amount !== total) {
        return sendJson(res, 409, { error: 'This checkout has already started with different delivery details. Close checkout and start again.' });
      }
      if (order.payment_url && order.paystack_reference && order.payment_status === 'pending') {
        return sendJson(res, 200, { orderNumber: order.order_number, paymentUrl: order.payment_url, total });
      }
      if (order.payment_status === 'initializing') {
        const lockAge = Date.now() - Date.parse(order.updated_at || order.created_at);
        if (!Number.isFinite(lockAge) || lockAge < 120000) {
          return sendJson(res, 409, { error: 'Secure checkout is already opening. Wait a moment and try again.' });
        }
        const released = await updateOrder(order.id, { payment_status: 'not_started' }, '&payment_status=eq.initializing');
        if (!released) return sendJson(res, 409, { error: 'Secure checkout is already opening. Wait a moment and try again.' });
        order = released;
      }
    }

    const claimed = await updateOrder(order.id, { payment_status: 'initializing' }, '&payment_status=eq.not_started');
    if (!claimed) {
      order = await getOrderById(order.id);
      if (order?.payment_status === 'pending' && order.payment_url) {
        return sendJson(res, 200, { orderNumber: order.order_number, paymentUrl: order.payment_url, total });
      }
      return sendJson(res, 409, { error: 'Secure checkout is already opening. Wait a moment and try again.' });
    }

    const reference = `MID-${order.order_number}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    try {
      const payment = await initializePayment({
        email: customer.email,
        amountNaira: total,
        reference,
        callbackUrl: `${siteUrl}/payment-return`,
        metadata: { order_id: order.id, order_number: order.order_number },
      });
      let paymentUrl;
      try { paymentUrl = new URL(payment?.authorization_url); } catch { paymentUrl = null; }
      if (!paymentUrl || paymentUrl.protocol !== 'https:'
        || !(paymentUrl.hostname === 'paystack.com' || paymentUrl.hostname.endsWith('.paystack.com'))) {
        throw new Error('The payment service did not return a secure checkout link.');
      }
      const updated = await updateOrder(order.id, {
        paystack_reference: reference,
        payment_url: paymentUrl.href,
        payment_status: 'pending',
        shipping_status: 'awaiting_payment',
      }, '&status=eq.awaiting_payment&payment_status=eq.initializing');
      if (!updated) {
        await updateOrder(order.id, { payment_status: 'not_started' }, '&payment_status=eq.initializing').catch(() => {});
        return sendJson(res, 503, { error: 'We could not finish opening the payment page. Refresh checkout and try again.' });
      }
      return sendJson(res, 201, { orderNumber: updated.order_number, paymentUrl: paymentUrl.href, total });
    } catch (error) {
      await updateOrder(order.id, { payment_status: 'not_started' }, '&payment_status=eq.initializing').catch(() => {});
      throw error;
    }
  } catch (error) {
    console.error('Checkout could not start', error);
    return sendJson(res, 503, { error: 'We could not start payment right now. Your card has not been charged. Please try again.' });
  }
};
