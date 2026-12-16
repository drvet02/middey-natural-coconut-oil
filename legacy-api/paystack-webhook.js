const { verifyWebhookSignature } = require('../lib/paystack');
const { confirmPayment } = require('../lib/payment-processing');
const { sendJson } = require('../lib/http');

async function readRawBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 1024 * 1024) throw new Error('Request body too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const rawBody = await readRawBody(req);
    if (!verifyWebhookSignature(rawBody, req.headers)) return sendJson(res, 401, { error: 'Invalid payment signature.' });
    const event = JSON.parse(rawBody.toString('utf8'));
    if (event.event === 'charge.success' && event.data?.reference) await confirmPayment(String(event.data.reference));
    return sendJson(res, 200, { received: true });
  } catch (error) {
    console.error('Payment webhook failed', error);
    return sendJson(res, 500, { error: 'Webhook processing failed.' });
  }
};

module.exports.config = { api: { bodyParser: false } };
