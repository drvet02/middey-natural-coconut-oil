const crypto = require('node:crypto');

function secretKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error('Paystack is not configured.');
  return key;
}

async function paystackRequest(path, options = {}) {
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.status) {
    console.error('Paystack request failed', response.status, data?.message || response.statusText);
    throw new Error('Payment service is temporarily unavailable.');
  }
  return data.data;
}

async function initializePayment({ email, amountNaira, reference, callbackUrl, metadata }) {
  return paystackRequest('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email,
      amount: String(amountNaira * 100),
      currency: 'NGN',
      reference,
      callback_url: callbackUrl,
      metadata,
    }),
  });
}

async function verifyPayment(reference) {
  return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
}

function safeEqualHex(left, right) {
  if (!/^[a-f\d]+$/i.test(left || '') || !/^[a-f\d]+$/i.test(right || '') || left.length !== right.length) return false;
  return crypto.timingSafeEqual(Buffer.from(left, 'hex'), Buffer.from(right, 'hex'));
}

function verifyWebhookSignature(rawBody, headers) {
  const currentSignature = headers['paystack-signature'];
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  if (currentSignature && webhookSecret) {
    const parts = Object.fromEntries(currentSignature.split(',').map((part) => part.trim().split(/=(.*)/s).slice(0, 2)));
    const timestamp = Number(parts.t);
    if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
    const expected = crypto.createHmac('sha512', webhookSecret).update(`${parts.t}.`).update(rawBody).digest('hex');
    const signatures = currentSignature.split(',').map((part) => part.trim()).filter((part) => part.startsWith('v1=')).map((part) => part.slice(3).split(':').pop());
    return signatures.some((signature) => safeEqualHex(expected, signature));
  }
  const legacySignature = headers['x-paystack-signature'];
  if (!legacySignature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const expected = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(rawBody).digest('hex');
  return safeEqualHex(expected, legacySignature);
}

module.exports = { initializePayment, verifyPayment, verifyWebhookSignature };
