const crypto = require('node:crypto');
const { getOrderById, listOrders, updateOrder } = require('../lib/db');
const { initializePayment } = require('../lib/paystack');
const { sendQuote, sendStatusUpdate } = require('../lib/email');
const { retryShipment } = require('../lib/shipment-processing');
const { sendJson, onlyMethod, siteUrlForRequest } = require('../lib/http');

function authorized(req) {
  const expected = process.env.ADMIN_TOKEN || '';
  const supplied = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length >= 32 && left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  if (!authorized(req)) return sendJson(res, 401, { error: 'We couldn’t verify that access token. Check it and try again.' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return sendJson(res, 400, { error: 'Invalid admin request.' }); }

  try {
    if (body.action === 'list') return sendJson(res, 200, { orders: await listOrders() });
    if (!['quote', 'status', 'retry_shipping'].includes(body.action)) return sendJson(res, 400, { error: 'Unknown admin action.' });
    const orderId = String(body.orderId || '');
    if (!/^[\da-f-]{36}$/i.test(orderId)) return sendJson(res, 400, { error: 'Invalid order.' });
    const order = await getOrderById(orderId);
    if (!order) return sendJson(res, 404, { error: 'Order not found.' });

    if (body.action === 'retry_shipping') {
      const updated = await retryShipment(order.id);
      return sendJson(res, 200, { order: updated });
    }

    if (body.action === 'quote') {
      if (order.status !== 'awaiting_quote') return sendJson(res, 409, { error: 'This order is not waiting for a quote.' });
      const productSubtotal = Number(body.productSubtotal ?? (order.has_quote_items ? NaN : order.product_subtotal));
      const deliveryFee = Number(body.deliveryFee);
      if (!Number.isSafeInteger(productSubtotal) || productSubtotal < 1 || productSubtotal > 1000000000
        || !Number.isSafeInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 100000000) {
        return sendJson(res, 400, { error: 'Enter a valid product amount and delivery fee in whole naira.' });
      }
      const total = productSubtotal + deliveryFee;
      const siteUrl = siteUrlForRequest(req);
      if (!siteUrl) return sendJson(res, 503, { error: 'The site URL is not configured.' });
      const reference = `MID-${order.order_number}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const payment = await initializePayment({
        email: order.customer.email,
        amountNaira: total,
        reference,
        callbackUrl: `${siteUrl}/payment-return`,
        metadata: { order_id: order.id, order_number: order.order_number },
      });
      const updated = await updateOrder(order.id, {
        product_subtotal: productSubtotal,
        delivery_fee: deliveryFee,
        total_amount: total,
        paystack_reference: reference,
        payment_url: payment.authorization_url,
        status: 'awaiting_payment',
        payment_status: 'pending',
      }, '&status=eq.awaiting_quote');
      if (!updated) return sendJson(res, 409, { error: 'The order changed while you were quoting it. Reload and try again.' });
      const emailSent = await sendQuote(updated, payment.authorization_url).catch((error) => {
        console.error('Quote email failed', error);
        return false;
      });
      return sendJson(res, 200, { order: updated, paymentUrl: payment.authorization_url, emailSent });
    }

    const nextStatus = String(body.status || '');
    const validTransition = (order.status === 'processing' && nextStatus === 'dispatched')
      || (order.status === 'dispatched' && nextStatus === 'delivered');
    if (!validTransition || order.payment_status !== 'paid') return sendJson(res, 409, { error: 'That order status change is not allowed.' });
    const trackingDetails = String(body.trackingDetails || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 300);
    if (nextStatus === 'dispatched' && !trackingDetails) return sendJson(res, 400, { error: 'Add a delivery or tracking update before dispatching.' });
    const filter = order.status === 'processing' ? '&status=eq.processing' : '&status=eq.dispatched';
    const updated = await updateOrder(order.id, { status: nextStatus, tracking_details: trackingDetails || order.tracking_details }, filter);
    if (!updated) return sendJson(res, 409, { error: 'The order changed. Reload and try again.' });
    const emailSent = await sendStatusUpdate(updated).catch((error) => {
      console.error('Order status email failed', error);
      return false;
    });
    return sendJson(res, 200, { order: updated, emailSent });
  } catch (error) {
    console.error('Admin order action failed', error);
    return sendJson(res, 503, { error: 'The order action could not be completed. Please try again.' });
  }
};
