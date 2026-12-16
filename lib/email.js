const BUSINESS_EMAIL = 'avosegamumausi@gmail.com';
const nodemailer = require('nodemailer');
let smtpTransport = null;
let smtpTransportKey = '';

function formatMoney(amount) {
  return `₦${Number(amount || 0).toLocaleString('en-NG')}`;
}

function parseBoolean(value, fallback) {
  if (value == null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).trim().toLowerCase());
}

function smtpSettings() {
  const names = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM_EMAIL'];
  const configured = names.some((name) => String(process.env[name] || '').trim());
  if (!configured) return null;

  const host = String(process.env.SMTP_HOST || '').trim();
  const from = String(process.env.SMTP_FROM_EMAIL || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '');
  const port = Number(process.env.SMTP_PORT || 587);
  if (!host || !from || !Number.isSafeInteger(port) || port < 1 || port > 65535 || Boolean(user) !== Boolean(pass)) {
    throw new Error('SMTP configuration is incomplete. Check SMTP_HOST, SMTP_PORT, SMTP_FROM_EMAIL, SMTP_USER, and SMTP_PASS.');
  }
  const secure = parseBoolean(process.env.SMTP_SECURE, port === 465);
  const requireTLS = parseBoolean(process.env.SMTP_REQUIRE_TLS, !secure);
  return { host, port, secure, requireTLS, user, pass, from };
}

function getSmtpTransport(settings) {
  const key = JSON.stringify([settings.host, settings.port, settings.secure, settings.requireTLS, settings.user, settings.pass]);
  if (smtpTransport && smtpTransportKey === key) return smtpTransport;
  smtpTransport?.close();
  smtpTransportKey = key;
  smtpTransport = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    requireTLS: settings.requireTLS,
    auth: settings.user ? { user: settings.user, pass: settings.pass } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return smtpTransport;
}

async function sendEmail({ to, subject, text }) {
  let settings;
  try { settings = smtpSettings(); }
  catch (error) {
    console.error(error.message);
    return false;
  }

  if (settings) {
    try {
      await getSmtpTransport(settings).sendMail({
        from: settings.from,
        to,
        replyTo: process.env.SMTP_REPLY_TO || BUSINESS_EMAIL,
        subject,
        text,
      });
      return true;
    } catch (error) {
      console.error('SMTP email failed', error.code || error.message || error);
      return false;
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: BUSINESS_EMAIL, subject, text }),
    });
    if (!response.ok) {
      console.error('Resend rejected a message', response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Resend email failed', error.message || error);
    return false;
  }
}

function orderLines(items) {
  return items.map((item) => item.size === 'bulk'
    ? `- ${item.title}, ${item.quantity} litres — ${formatMoney(item.unitPrice)} per litre`
    : `- ${item.title}, ${item.sizeLabel} × ${item.quantity}${item.requiresQuote ? ' (quote requested)' : ` — ${formatMoney(item.unitPrice)} each`}`).join('\n');
}

async function sendOrderReceived(order) {
  const customerText = [
    `Hello ${order.customer.name},`, '',
    `We received your MIDDEY order request (${order.order_number}).`, '',
    orderLines(order.items), '',
    `Product subtotal: ${order.has_quote_items ? 'A bulk quote is required' : formatMoney(order.product_subtotal)}`,
    'Delivery charge: to be confirmed for your destination.',
    'We will review the request and email you the confirmed amount and secure payment instructions. No payment has been taken yet.', '',
    `Questions? Email ${BUSINESS_EMAIL}.`, '', 'MIDDEY Natural Coconut Oil',
  ].join('\n');
  const adminText = [
    `New MIDDEY order request: ${order.order_number}`, '',
    `Customer: ${order.customer.name}`,
    `Email: ${order.customer.email}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}, ${order.customer.city}, ${order.customer.state}`,
    `Customer note: ${order.customer.deliveryNote || 'None'}`, '',
    orderLines(order.items), '',
    `Known-price subtotal: ${formatMoney(order.product_subtotal)}`,
    `Bulk quote required: ${order.has_quote_items ? 'Yes' : 'No'}`,
  ].join('\n');
  const [customerSent, adminSent] = await Promise.all([
    sendEmail({ to: order.customer.email, subject: `MIDDEY received order request ${order.order_number}`, text: customerText }),
    process.env.ADMIN_EMAIL ? sendEmail({ to: process.env.ADMIN_EMAIL, subject: `New MIDDEY order request ${order.order_number}`, text: adminText }) : Promise.resolve(false),
  ]);
  return { customerSent, adminSent };
}

async function sendQuote(order, paymentUrl) {
  const text = [
    `Hello ${order.customer.name},`, '',
    `Your MIDDEY order ${order.order_number} is ready for payment.`, '',
    orderLines(order.items), '',
    `Products: ${formatMoney(order.product_subtotal)}`,
    `Delivery: ${formatMoney(order.delivery_fee)}`,
    `Total: ${formatMoney(order.total_amount)}`, '',
    `Pay securely using this Paystack link: ${paymentUrl}`, '',
    'Your order will be prepared after payment is confirmed.',
    `Questions? Email ${BUSINESS_EMAIL}.`, '', 'MIDDEY Natural Coconut Oil',
  ].join('\n');
  return sendEmail({ to: order.customer.email, subject: `MIDDEY order ${order.order_number}: confirmed total and payment`, text });
}

async function sendPaid(order) {
  const text = [
    `Hello ${order.customer.name},`, '',
    `Payment for MIDDEY order ${order.order_number} has been confirmed.`, '',
    orderLines(order.items), '',
    `Products: ${formatMoney(order.product_subtotal)}`,
    `Delivery: ${formatMoney(order.delivery_fee)}`,
    `Courier: ${order.shipping_option?.courierName || 'Selected delivery service'}`,
    `Paid total: ${formatMoney(order.total_amount)}`, '',
    'We are preparing your order. We will send another update when the courier booking is confirmed.', '',
    `Questions? Email ${BUSINESS_EMAIL}.`, '', 'MIDDEY Natural Coconut Oil',
  ].join('\n');
  const adminText = [
    `Payment confirmed for MIDDEY order ${order.order_number}.`, '',
    `Customer: ${order.customer.name}`,
    `Email: ${order.customer.email}`,
    `Phone: ${order.customer.phone}`,
    `Address: ${order.customer.address}, ${order.customer.city}, ${order.customer.state}`,
    `Delivery note: ${order.customer.deliveryNote || 'None'}`, '',
    orderLines(order.items), '',
    `Products: ${formatMoney(order.product_subtotal)}`,
    `Delivery: ${formatMoney(order.delivery_fee)}`,
    `Courier: ${order.shipping_option?.courierName || 'Selected delivery service'}`,
    `Paid total: ${formatMoney(order.total_amount)}`,
  ].join('\n');
  const [customerSent, adminSent] = await Promise.all([
    sendEmail({ to: order.customer.email, subject: `Payment confirmed for MIDDEY order ${order.order_number}`, text }),
    process.env.ADMIN_EMAIL ? sendEmail({ to: process.env.ADMIN_EMAIL, subject: `Payment received: MIDDEY order ${order.order_number}`, text: adminText }) : Promise.resolve(false),
  ]);
  return customerSent && adminSent;
}

async function sendShipmentBooked(order) {
  const tracking = order.tracking_url ? `Track your delivery: ${order.tracking_url}` : 'Your courier booking is confirmed. We will send tracking details when they are available.';
  const service = order.shipping_option?.serviceType === 'dropoff'
    ? `MIDDEY will take the parcel to ${order.shipping_option?.dropoffStation?.name || 'the courier drop-off station'}.${order.shipping_option?.dropoffStation?.address ? ` Details: ${order.shipping_option.dropoffStation.address}` : ''}`
    : 'The courier will collect the parcel from MIDDEY’s Badagry dispatch address.';
  const text = [
    `Hello ${order.customer.name},`, '',
    `Delivery for MIDDEY order ${order.order_number} has been booked with ${order.courier_name || order.shipping_option?.courierName || 'a courier'}.`,
    service,
    order.delivery_eta ? `Estimated delivery: ${order.delivery_eta}` : '',
    order.tracking_code ? `Tracking number: ${order.tracking_code}` : '',
    tracking, '',
    `Questions? Email ${BUSINESS_EMAIL}.`, '', 'MIDDEY Natural Coconut Oil',
  ].filter(Boolean).join('\n');
  return sendEmail({ to: order.customer.email, subject: `Delivery booked for MIDDEY order ${order.order_number}`, text });
}

async function sendShippingBookingFailed(order) {
  if (!process.env.ADMIN_EMAIL) return false;
  const nextStep = order.shipping_status === 'booking_unknown'
    ? 'The request outcome is uncertain. Check Shipbubble for this shipment before retrying so a duplicate label is not created.'
    : 'Shipbubble rejected the booking. Check the wallet/account settings, then retry the shipment in /admin.';
  const text = [
    `Shipbubble needs attention for paid MIDDEY order ${order.order_number}.`, '',
    `Customer: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`,
    `Email: ${order.customer.email}`,
    `Address: ${order.customer.address}, ${order.customer.city}, ${order.customer.state}`,
    `Courier selected: ${order.shipping_option?.courierName || 'Unknown'}`,
    `Provider message: ${order.shipping_error || 'No additional detail was returned.'}`,
    `Order is paid. ${nextStep}`,
  ].join('\n');
  return sendEmail({ to: process.env.ADMIN_EMAIL, subject: `Delivery booking needs attention: ${order.order_number}`, text });
}

async function sendStatusUpdate(order) {
  const statusText = order.status === 'dispatched'
    ? `Your MIDDEY order ${order.order_number} has been dispatched.${order.tracking_details ? `\n\nDelivery details: ${order.tracking_details}` : ''}`
    : `Your MIDDEY order ${order.order_number} has been marked delivered.`;
  return sendEmail({ to: order.customer.email, subject: `MIDDEY order ${order.order_number}: ${order.status}`, text: [`Hello ${order.customer.name},`, '', statusText, '', `Questions? Email ${BUSINESS_EMAIL}.`, '', 'MIDDEY Natural Coconut Oil'].join('\n') });
}

module.exports = { sendEmail, sendOrderReceived, sendQuote, sendPaid, sendShipmentBooked, sendShippingBookingFailed, sendStatusUpdate, formatMoney };
