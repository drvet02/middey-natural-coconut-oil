'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';

function money(value) {
  return value == null ? 'Not set' : `₦${Number(value).toLocaleString('en-NG')}`;
}

function safePaystackUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && (url.hostname === 'paystack.com' || url.hostname.endsWith('.paystack.com'))
      ? url.href
      : null;
  } catch {
    return null;
  }
}

async function requestAdmin(token, payload) {
  const response = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'The order desk request failed.');
  return result;
}

function QuoteForm({ order, callAdmin, reloadOrders }) {
  const [productSubtotal, setProductSubtotal] = useState(order.has_quote_items ? '' : String(order.product_subtotal ?? ''));
  const [deliveryFee, setDeliveryFee] = useState('');
  const [message, setMessage] = useState('');
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('Creating a secure payment link…');
    setPaymentUrl(null);
    try {
      const result = await callAdmin({
        action: 'quote',
        orderId: order.id,
        productSubtotal: Number(productSubtotal),
        deliveryFee: Number(deliveryFee),
      });
      setMessage(result.emailSent
        ? 'Quote and payment link sent to the customer.'
        : 'Payment link created, but the email could not be sent. Open the link below and contact the customer.');
      setPaymentUrl(safePaystackUrl(result.paymentUrl));
      await reloadOrders(false);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-action-form quote-form" onSubmit={submit}>
      <label>
        {order.has_quote_items ? 'Combined total for all products (NGN)' : 'Product total (NGN)'}
        <input type="number" name="productSubtotal" min="1" step="1" required value={productSubtotal} onChange={(event) => setProductSubtotal(event.target.value)} />
      </label>
      <p className="admin-field-hint">{order.has_quote_items ? 'Include every line in the order, including the bulk quote items.' : 'The current product subtotal is prefilled.'}</p>
      <label>
        Delivery fee (NGN)
        <input type="number" name="deliveryFee" min="0" step="1" required value={deliveryFee} onChange={(event) => setDeliveryFee(event.target.value)} />
      </label>
      <button className="button button-small" type="submit" disabled={busy}>Send payment link</button>
      {message && <p className="admin-action-status" role="status">{message}{paymentUrl && <><br /><a href={paymentUrl} target="_blank" rel="noopener noreferrer">Open Paystack payment link</a></>}</p>}
    </form>
  );
}

function StatusForm({ order, callAdmin, reloadOrders }) {
  const [trackingDetails, setTrackingDetails] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const nextStatus = order.status === 'processing' ? 'dispatched' : 'delivered';
  const dispatched = nextStatus === 'dispatched';

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('Updating order…');
    try {
      const result = await callAdmin({ action: 'status', orderId: order.id, status: nextStatus, trackingDetails });
      setMessage(result.emailSent ? 'Order updated and email sent to the customer.' : 'Order updated, but the email could not be sent.');
      await reloadOrders(false);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-action-form" onSubmit={submit}>
      {dispatched && <label>Delivery / tracking update<textarea required maxLength={300} rows={2} value={trackingDetails} onChange={(event) => setTrackingDetails(event.target.value)} /></label>}
      <button className="button button-small" type="submit" disabled={busy}>{dispatched ? 'Mark dispatched & email customer' : 'Mark delivered & email customer'}</button>
      {message && <p className="admin-action-status" role="status">{message}</p>}
    </form>
  );
}

function ShipmentRetry({ order, callAdmin, reloadOrders }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('Retrying Shipbubble booking…');
    try {
      const result = await callAdmin({ action: 'retry_shipping', orderId: order.id });
      setMessage(result.order?.shipping_status === 'booked'
        ? 'Courier booking is confirmed.'
        : 'The courier booking still needs attention. Check the Shipbubble account and retry.');
      await reloadOrders(false);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-action-form" onSubmit={submit}>
      <button className="button button-small" type="submit" disabled={busy}>Retry courier booking</button>
      {message && <p className="admin-action-status" role="status">{message}</p>}
    </form>
  );
}

function ShipmentSummary({ order, callAdmin, reloadOrders }) {
  if (!order.shipping_provider) return null;
  const chosen = order.shipping_option || {};
  const trackingUrl = (() => {
    try {
      const url = new URL(order.tracking_url);
      return url.protocol === 'https:' ? url.href : null;
    } catch {
      return null;
    }
  })();
  const serviceType = chosen.serviceType === 'dropoff' ? 'Drop off' : 'Pickup';
  const shippingStatus = String(order.shipping_status || 'not set').replaceAll('_', ' ');
  const difference = Number(order.delivery_fee || 0) - Number(chosen.providerCost || 0);

  return (
    <section className="admin-shipping">
      <h3>Delivery booking</h3>
      <p>{chosen.courierName || 'Courier'} · {serviceType} · {shippingStatus}</p>
      {chosen.providerCost != null && Number.isFinite(Number(chosen.providerCost)) && <p>Shipbubble wallet estimate: {money(chosen.providerCost)} · Difference from customer delivery fee: {money(difference)}</p>}
      {chosen.deliveryEta && <p>Estimated delivery: {chosen.deliveryEta}</p>}
      {chosen.dropoffStation?.name && <p>Drop-off station: {chosen.dropoffStation.name}{chosen.dropoffStation.address ? ` · ${chosen.dropoffStation.address}` : ''}</p>}
      {order.shipbubble_order_id && <p>Shipbubble reference: {order.shipbubble_order_id}</p>}
      {order.shipping_error && <p>Booking issue: {order.shipping_error}</p>}
      {order.tracking_code && <p>Tracking number: {order.tracking_code}</p>}
      {order.shipping_status === 'booking' && <p>Courier booking is still in progress or needs reconciliation. Check Shipbubble before retrying.</p>}
      {order.shipping_status === 'booking_unknown' && <p>Check Shipbubble for this shipment before retrying. The request may have created a label even though MIDDEY did not receive confirmation.</p>}
      {trackingUrl && <a href={trackingUrl} target="_blank" rel="noopener noreferrer">Track shipment</a>}
      {order.shipping_status === 'booking_failed' && <ShipmentRetry order={order} callAdmin={callAdmin} reloadOrders={reloadOrders} />}
    </section>
  );
}

function OrderCard({ order, callAdmin, reloadOrders }) {
  const customer = order.customer || {};
  const createdAt = new Date(order.created_at);
  const createdLabel = Number.isNaN(createdAt.getTime()) ? 'Date unavailable' : createdAt.toLocaleString();
  const paymentUrl = safePaystackUrl(order.payment_url);

  return (
    <article className="admin-order">
      <div className="admin-order-head">
        <div><h2>{order.order_number}</h2><p>{createdLabel}</p></div>
        <span className="order-status-pill">{String(order.status || 'unknown').replaceAll('_', ' ')} · {order.payment_status || 'unknown'}</span>
      </div>
      <div className="admin-customer">
        <p>{customer.name} · {customer.phone}</p>
        <p>{customer.email}</p>
        <p>{customer.address}, {customer.city}, {customer.state}</p>
        {customer.deliveryNote && <p>Delivery note: {customer.deliveryNote}</p>}
      </div>
      <ul className="admin-items">
        {(Array.isArray(order.items) ? order.items : []).map((item, index) => (
          <li key={`${item.productId || item.title}-${item.size}-${index}`}>
            {item.size === 'bulk'
              ? `${item.title} · ${item.quantity} litres · ${money(item.unitPrice)} per litre`
              : `${item.title} · ${item.sizeLabel} × ${item.quantity} · ${item.requiresQuote ? 'quote needed' : `${money(item.unitPrice)} each`}`}
          </li>
        ))}
      </ul>
      <p className="admin-order-summary">Products: {money(order.product_subtotal)} · Delivery: {money(order.delivery_fee)} · Total: {money(order.total_amount)}</p>
      <ShipmentSummary order={order} callAdmin={callAdmin} reloadOrders={reloadOrders} />
      {order.status === 'awaiting_quote' && <QuoteForm order={order} callAdmin={callAdmin} reloadOrders={reloadOrders} />}
      {order.payment_status === 'paid' && ['processing', 'dispatched'].includes(order.status) && <StatusForm order={order} callAdmin={callAdmin} reloadOrders={reloadOrders} />}
      {order.status === 'awaiting_payment' && paymentUrl && <p><a href={paymentUrl} target="_blank" rel="noopener noreferrer">Open payment link</a></p>}
    </article>
  );
}

export default function OrderDesk() {
  const tokenRef = useRef('');
  const [tokenInput, setTokenInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('Enter your administrator access token to view and manage orders.');
  const [loading, setLoading] = useState(false);
  const callAdmin = useCallback((payload) => requestAdmin(tokenRef.current, payload), []);

  const loadOrders = useCallback(async (showMessage = true) => {
    const token = tokenRef.current;
    if (!token) return;
    if (showMessage) setStatus('Loading orders…');
    setLoading(true);
    try {
      const result = await requestAdmin(token, { action: 'list' });
      const nextOrders = Array.isArray(result.orders) ? result.orders : [];
      setOrders(nextOrders);
      setStatus(nextOrders.length === 0
        ? 'No orders to show.'
        : `Showing the ${nextOrders.length} most recent order${nextOrders.length === 1 ? '' : 's'}.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  async function connect(event) {
    event.preventDefault();
    tokenRef.current = tokenInput.trim();
    setTokenInput('');
    setConnected(Boolean(tokenRef.current));
    await loadOrders();
  }

  function disconnect() {
    tokenRef.current = '';
    setConnected(false);
    setOrders([]);
    setStatus('Disconnected. The token was cleared from this page.');
  }

  return (
    <>
      <header className="site-header">
        <Link className="wordmark" href="/">MIDDEY</Link>
        <Link className="text-link" href="/">View storefront</Link>
      </header>
      <main className="admin-content">
        <p className="eyebrow">MIDDEY · Private operations</p>
        <h1>Order desk</h1>
        <p className="admin-intro">Review orders, track courier bookings, retry failed bookings, and update dispatch status. Older quote requests are also listed.</p>
        <form className="admin-login" onSubmit={connect}>
          <label>Administrator access token<input type="password" name="token" autoComplete="current-password" required minLength={32} value={tokenInput} onChange={(event) => setTokenInput(event.target.value)} /></label>
          <button className="button" type="submit" disabled={loading}>Access order desk</button>
        </form>
        <div className="admin-toolbar">
          <p role="status" aria-live="polite">{status}</p>
          {connected && <button className="button button-small" type="button" onClick={() => loadOrders()} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>}
          {connected && <button className="text-button" type="button" onClick={disconnect}>Disconnect</button>}
        </div>
        <section className="orders-list" aria-label="Customer orders">
          {orders.map((order) => <OrderCard key={order.id} order={order} callAdmin={callAdmin} reloadOrders={loadOrders} />)}
        </section>
      </main>
    </>
  );
}
