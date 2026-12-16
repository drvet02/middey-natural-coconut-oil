let cachedPackageCategoryId;

function config() {
  const apiKey = process.env.SHIPBUBBLE_API_KEY;
  const senderAddressCode = Number(process.env.SHIPBUBBLE_SENDER_ADDRESS_CODE);
  if (!apiKey || !Number.isSafeInteger(senderAddressCode) || senderAddressCode < 1) {
    throw new Error('Live delivery rates are not configured yet.');
  }
  return { apiKey, senderAddressCode };
}

async function request(path, options = {}) {
  const { apiKey } = config();
  const response = await fetch(`https://api.shipbubble.com/v1${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.status !== 'success') {
    const message = typeof data?.message === 'string' ? data.message : 'The delivery provider could not complete that request.';
    console.error('Shipbubble request failed', response.status, message);
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data.data;
}

async function getPackageCategoryId() {
  const configured = Number(process.env.SHIPBUBBLE_PACKAGE_CATEGORY_ID);
  if (Number.isSafeInteger(configured) && configured > 0) return configured;
  if (cachedPackageCategoryId) return cachedPackageCategoryId;
  const categories = await request('/shipping/labels/categories');
  const packageCategory = Array.isArray(categories)
    ? categories.find((item) => ['groceries', 'food'].includes(String(item.category || '').trim().toLowerCase()))
    : null;
  if (!packageCategory || !Number.isSafeInteger(Number(packageCategory.category_id))) {
    throw new Error('The Shipbubble package category is unavailable. Set SHIPBUBBLE_PACKAGE_CATEGORY_ID to a valid category ID.');
  }
  cachedPackageCategoryId = Number(packageCategory.category_id);
  return cachedPackageCategoryId;
}

function nextPickupDate() {
  const parts = new Map(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((part) => [part.type, part.value]));
  const dayOffset = Number(parts.get('hour')) >= 18 ? 2 : 1;
  const date = new Date(`${parts.get('year')}-${parts.get('month')}-${parts.get('day')}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

async function validateDestination(customer, address) {
  const data = await request('/shipping/address/validate', {
    method: 'POST',
    body: JSON.stringify({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address,
    }),
  });
  if (!Number.isSafeInteger(Number(data?.address_code)) || !data.formatted_address) {
    throw new Error('We could not verify that delivery address. Add a street address and try again.');
  }
  if (String(data.country_code || '').toUpperCase() !== 'NG') {
    throw new Error('MIDDEY checkout currently supports delivery addresses in Nigeria.');
  }
  return data;
}

async function getRates({ destinationCode, pickupDate, packageItems, packageDimension, deliveryInstructions }) {
  const { senderAddressCode } = config();
  const categoryId = await getPackageCategoryId();
  return request('/shipping/fetch_rates', {
    method: 'POST',
    body: JSON.stringify({
      sender_address_code: senderAddressCode,
      reciever_address_code: Number(destinationCode),
      pickup_date: pickupDate,
      category_id: categoryId,
      package_items: packageItems,
      package_dimension: packageDimension,
      delivery_instructions: deliveryInstructions || undefined,
    }),
  });
}

async function createShipment({ requestToken, courierId, serviceCode }) {
  return request('/shipping/labels', {
    method: 'POST',
    body: JSON.stringify({ request_token: requestToken, courier_id: String(courierId), service_code: String(serviceCode) }),
  });
}

module.exports = { validateDestination, getRates, createShipment, nextPickupDate };
