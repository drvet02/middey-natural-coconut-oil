const { getOrderById, updateOrder } = require('./db');
const { createShipment } = require('./shipbubble');
const { sendShipmentBooked, sendShippingBookingFailed } = require('./email');

function safeError(error) {
  return String(error?.message || 'Shipbubble booking could not be confirmed.')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .slice(0, 500);
}

async function recordBookingIssue(order, status, error) {
  const updated = await updateOrder(order.id, {
    shipping_status: status,
    shipping_error: safeError(error),
  }, '&shipping_status=eq.booking').catch((saveError) => {
    console.error('Could not save Shipbubble booking issue', saveError.message || saveError);
    return null;
  });
  if (updated) await sendShippingBookingFailed(updated).catch((emailError) => console.error('Shipment failure email failed', emailError));
  const current = updated || await getOrderById(order.id);
  if (!updated && current?.shipping_status === 'booked') {
    await sendShipmentBooked(current).catch((emailError) => console.error('Shipment email failed', emailError));
  }
  return current;
}

async function ensureShipmentBooked(order) {
  if (!order || order.shipping_provider !== 'shipbubble' || order.shipping_status !== 'awaiting_booking') return order;
  const claimed = await updateOrder(order.id, { shipping_status: 'booking', shipping_error: null }, '&shipping_status=eq.awaiting_booking');
  if (!claimed) return getOrderById(order.id);

  let shipment;
  try {
    shipment = await createShipment({
      requestToken: claimed.shipbubble_request_token,
      courierId: claimed.shipping_option?.courierId,
      serviceCode: claimed.shipping_option?.serviceCode,
    });
  } catch (error) {
    // A provider 4xx response means it rejected the request. Network and 5xx errors have an uncertain outcome.
    const status = Number(error.status) >= 400 && Number(error.status) < 500 ? 'booking_failed' : 'booking_unknown';
    console.error('Shipbubble could not confirm shipment booking', error.message || error);
    return recordBookingIssue(claimed, status, error);
  }

  if (!shipment?.order_id && !shipment?.id) {
    return recordBookingIssue(claimed, 'booking_unknown', new Error('Shipbubble returned success without a shipment reference. Check the Shipbubble account before retrying.'));
  }

  let updated;
  try {
    updated = await updateOrder(claimed.id, {
      shipping_status: 'booked',
      shipping_error: null,
      shipbubble_order_id: String(shipment.order_id || shipment.id),
      courier_name: shipment.courier?.name || claimed.shipping_option?.courierName || null,
      tracking_code: shipment.courier?.tracking_code || shipment.tracking_code || null,
      tracking_url: shipment.tracking_url || null,
      delivery_eta: claimed.shipping_option?.deliveryEta || null,
    }, '&shipping_status=eq.booking');
  } catch (error) {
    // The label may already exist and charge the wallet. Do not make it retryable until MIDDEY checks Shipbubble.
    return recordBookingIssue(claimed, 'booking_unknown', new Error(`Shipbubble created ${shipment.order_id || shipment.id}, but saving the tracking details failed: ${safeError(error)}`));
  }

  if (!updated) {
    const current = await getOrderById(claimed.id);
    if (current?.shipping_status === 'booking') {
      return recordBookingIssue(current, 'booking_unknown', new Error(`Shipbubble created ${shipment.order_id || shipment.id}, but MIDDEY's order record needs reconciliation.`));
    }
    return current;
  }
  await sendShipmentBooked(updated).catch((error) => console.error('Shipment email failed', error));
  return updated;
}

async function retryShipment(orderId) {
  const order = await getOrderById(orderId);
  if (!order || order.payment_status !== 'paid' || order.shipping_provider !== 'shipbubble' || order.shipping_status !== 'booking_failed') {
    throw new Error('This order is not ready for a delivery retry. Check its current booking status first.');
  }
  const reset = await updateOrder(order.id, { shipping_status: 'awaiting_booking', shipping_error: null }, '&shipping_status=eq.booking_failed');
  if (!reset) throw new Error('The order changed. Refresh the order desk and try again.');
  return ensureShipmentBooked(reset);
}

module.exports = { ensureShipmentBooked, retryShipment };
