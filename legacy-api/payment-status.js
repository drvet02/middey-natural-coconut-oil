const { confirmPayment } = require('../lib/payment-processing');
const { sendJson, onlyMethod } = require('../lib/http');

module.exports = async function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  const reference = String(req.query?.reference || '');
  if (!/^[A-Za-z0-9.=\-]{6,100}$/.test(reference)) return sendJson(res, 400, { error: 'Invalid payment reference.' });
  try {
    const result = await confirmPayment(reference);
    if (!result.found) return sendJson(res, 404, { error: 'Order not found.' });
    return sendJson(res, 200, {
      orderNumber: result.order.order_number,
      status: result.paid ? result.order.status : 'awaiting_payment',
      paid: result.paid,
      paymentUrl: result.paid ? null : result.order.payment_url,
    });
  } catch (error) {
    console.error('Payment status check failed', error);
    return sendJson(res, 503, { error: 'We could not verify payment yet. Please refresh in a moment.' });
  }
};
