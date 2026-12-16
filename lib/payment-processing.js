const { getOrderByReference, markOrderPaid } = require('./db');
const { verifyPayment } = require('./paystack');
const { sendPaid } = require('./email');
const { ensureShipmentBooked } = require('./shipment-processing');

async function confirmPayment(reference) {
  const order = await getOrderByReference(reference);
  if (!order) return { found: false };
  if (order.payment_status === 'paid') return { found: true, paid: true, order: await ensureShipmentBooked(order) };

  const transaction = await verifyPayment(reference);
  let metadata = transaction.metadata;
  if (typeof metadata === 'string') {
    try { metadata = JSON.parse(metadata); } catch { metadata = null; }
  }
  const correctOrder = transaction.reference === order.paystack_reference
    && transaction.amount === order.total_amount * 100
    && transaction.currency === 'NGN'
    && String(transaction.customer?.email || '').toLowerCase() === order.customer.email.toLowerCase()
    && metadata?.order_id === order.id;
  if (!correctOrder) throw new Error('Payment details did not match the order.');
  if (transaction.status !== 'success') return { found: true, paid: false, order, gatewayStatus: transaction.status };

  const updated = await markOrderPaid(order, transaction.paid_at || new Date().toISOString());
  if (!updated) {
    const current = await getOrderByReference(reference);
    if (current?.payment_status === 'paid') return { found: true, paid: true, order: current };
    throw new Error('Could not update payment status.');
  }
  const emailSent = await sendPaid(updated).catch((error) => {
    console.error('Payment notification email failed', error);
    return false;
  });
  const withShipment = await ensureShipmentBooked(updated);
  return { found: true, paid: true, order: withShipment, emailSent };
}

module.exports = { confirmPayment };
