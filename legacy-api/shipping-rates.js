const crypto = require('node:crypto');
const { buildLineItems } = require('../lib/catalog');
const { buildShippingPackage } = require('../lib/shipping-package');
const { insertShippingQuote } = require('../lib/db');
const { validateDestination, getRates, nextPickupDate } = require('../lib/shipbubble');
const { sendJson, onlyMethod, isAllowedRequestOrigin } = require('../lib/http');

function clean(value, maxLength) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLength) : '';
}

function validCustomer(source) {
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

module.exports = async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); }
  catch { return sendJson(res, 400, { error: 'Invalid delivery request.' }); }

  const requiredSettings = ['SITE_URL', 'SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SHIPBUBBLE_API_KEY', 'SHIPBUBBLE_SENDER_ADDRESS_CODE'];
  if (requiredSettings.some((name) => !process.env[name])) return sendJson(res, 503, { error: 'Delivery options are temporarily unavailable. Please try again shortly.' });
  if (!isAllowedRequestOrigin(req)) return sendJson(res, 403, { error: 'We couldn’t verify this delivery request. Refresh checkout and try again.' });
  if (clean(body.website, 200)) return sendJson(res, 400, { error: 'Unable to process this request.' });

  const customer = validCustomer(body.customer);
  if (customer.name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)
    || !/^[+()\d\s-]{7,30}$/.test(customer.phone)
    || customer.address.length < 5 || !customer.city || !customer.state) {
    return sendJson(res, 400, { error: 'Enter your full name, email, phone number, street address, city, and state to calculate delivery.' });
  }

  const requestId = String(body.requestId || '');
  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(requestId)) {
    return sendJson(res, 400, { error: 'Please refresh checkout and try again.' });
  }

  let built;
  let parcel;
  try {
    built = buildLineItems(body.items);
    parcel = buildShippingPackage(built.lines);
  } catch (error) {
    return sendJson(res, 400, { error: error.message });
  }

  try {
    const fullAddress = `${customer.address}, ${customer.city}, ${customer.state}, Nigeria`;
    const destination = await validateDestination(customer, fullAddress);
    const pickupDate = nextPickupDate();
    const response = await getRates({
      destinationCode: destination.address_code,
      pickupDate,
      packageItems: parcel.packageItems,
      packageDimension: parcel.packageDimension,
      deliveryInstructions: customer.deliveryNote,
    });
    if (typeof response?.request_token !== 'string' || !response.request_token) {
      throw new Error('The courier service did not return a valid rate reference. Please try again.');
    }
    const courierRates = Array.isArray(response?.couriers) ? response.couriers : [];
    const rates = courierRates
      .filter((rate) => ['NGN', '₦'].includes(String(rate?.rate_card_currency || rate?.currency || '').toUpperCase())
        && rate?.service_code && rate?.courier_id != null)
      .map((rate, index) => {
        const amount = Number(rate.rate_card_amount);
        if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(Math.ceil(amount))) return null;
        const walletAmount = Number(rate.total);
        return {
          id: `${index}`,
          courierId: String(rate.courier_id),
          courierName: clean(rate.courier_name, 100),
          serviceCode: clean(rate.service_code, 100),
          serviceType: clean(rate.service_type, 30),
          currency: 'NGN',
          fee: Math.ceil(amount),
          providerCost: Number.isFinite(walletAmount) && walletAmount >= 0 ? Math.ceil(walletAmount) : null,
          pickupEta: clean(rate.pickup_eta, 100),
          deliveryEta: clean(rate.delivery_eta, 100),
          deliveryEtaTime: clean(rate.delivery_eta_time, 100),
          dropoffStation: rate.dropoff_station ? {
            name: clean(rate.dropoff_station.name, 100),
            address: clean(rate.dropoff_station.address, 300),
          } : null,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.fee - b.fee);

    if (!rates.length) return sendJson(res, 422, { error: 'No courier option is available for this address and parcel size. Try another address or contact MIDDEY for help.' });
    const quoteId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString();
    await insertShippingQuote({
      id: quoteId,
      client_request_id: requestId,
      customer,
      items: built.lines,
      product_subtotal: built.subtotal,
      request_token: String(response.request_token || ''),
      destination_address_code: Number(destination.address_code),
      matched_address: String(destination.formatted_address),
      pickup_date: pickupDate,
      package_items: parcel.packageItems,
      package_dimension: parcel.packageDimension,
      package_weight_kg: parcel.weightKg,
      rates,
      expires_at: expiresAt,
    });

    return sendJson(res, 200, {
      quoteId,
      requestId,
      subtotal: built.subtotal,
      matchedAddress: destination.formatted_address,
      pickupDate,
      expiresAt,
      rates: rates.map(({ providerCost, ...rate }) => rate),
    });
  } catch (error) {
    console.error('Delivery rate request failed', error);
    return sendJson(res, 503, { error: 'We couldn’t retrieve delivery options right now. Please try again shortly or contact MIDDEY for help.' });
  }
};
