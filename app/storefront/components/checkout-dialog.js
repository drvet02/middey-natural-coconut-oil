'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useStore } from '../store-context';
import useNativeDialog from '../use-native-dialog';

const EMPTY_CUSTOMER = {
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  deliveryNote: '',
};

function formatMoney(value) {
  return `₦${Number(value).toLocaleString('en-NG')}`;
}

function createRequestId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

function rateDetails(rate) {
  const mode = rate.serviceType === 'dropoff' ? 'Drop off at courier station' : 'Courier pickup';
  const details = [mode, rate.deliveryEta].filter(Boolean);
  if (rate.serviceType === 'dropoff' && rate.dropoffStation?.name) details.push(rate.dropoffStation.name);
  return details.join(' · ');
}

function stationLink(address) {
  try {
    const url = new URL(address);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export default function CheckoutDialog() {
  const {
    checkoutOpen,
    setCheckoutOpen,
    cartItems,
    sizeLabels,
    subtotal,
    clearCart,
    setConfirmation,
  } = useStore();
  const dialogRef = useNativeDialog(checkoutOpen);
  const formRef = useRef(null);
  const websiteRef = useRef(null);
  const requestSequence = useRef(0);
  const customerSignature = useRef('');
  const [customer, setCustomer] = useState(EMPTY_CUSTOMER);
  const [activeQuote, setActiveQuote] = useState(null);
  const [rates, setRates] = useState([]);
  const [selectedRate, setSelectedRate] = useState(null);
  const [checkingRates, setCheckingRates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');

  const items = cartItems.map(({ productId, size, quantity }) => ({ productId, size, quantity }));
  const signature = JSON.stringify({ customer, items });
  customerSignature.current = signature;

  useEffect(() => {
    if (!checkoutOpen) return;
    requestSequence.current += 1;
    setCustomer(EMPTY_CUSTOMER);
    setActiveQuote(null);
    setRates([]);
    setSelectedRate(null);
    setCheckingRates(false);
    setSubmitting(false);
    setStatus('');
  }, [checkoutOpen]);

  function invalidateRates() {
    requestSequence.current += 1;
    setActiveQuote(null);
    setRates([]);
    setSelectedRate(null);
    setCheckingRates(false);
  }

  function dismissCheckout() {
    requestSequence.current += 1;
    setCheckingRates(false);
    setCheckoutOpen(false);
  }

  function updateCustomer(event) {
    const { name, value } = event.target;
    setCustomer((current) => ({ ...current, [name]: value }));
    invalidateRates();
    setStatus('');
  }

  function currentItems() {
    return cartItems.map(({ productId, size, quantity }) => ({ productId, size, quantity }));
  }

  async function calculateRates() {
    if (!formRef.current?.reportValidity()) return;
    if (cartItems.length === 0) {
      setStatus('Your basket is empty. Add an item before checkout.');
      return;
    }

    const sequence = ++requestSequence.current;
    const quoteRequestId = createRequestId();
    const signatureAtRequest = signature;
    setActiveQuote(null);
    setSelectedRate(null);
    setRates([]);
    setCheckingRates(true);
    setStatus('Checking available couriers and live delivery prices…');

    try {
      const response = await fetch('/api/shipping-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: quoteRequestId,
          website: websiteRef.current?.value || '',
          customer,
          items: currentItems(),
        }),
      });
      const result = await response.json().catch(() => ({ error: 'We could not read the delivery response. Please try again.' }));
      if (!response.ok) throw new Error(result.error || 'We could not get delivery options. Please try again.');
      if (sequence !== requestSequence.current || signatureAtRequest !== customerSignature.current) return;
      if (!result.quoteId || !Array.isArray(result.rates) || result.rates.length === 0) {
        throw new Error('No delivery option is available for this address and parcel. Contact MIDDEY for help.');
      }

      setActiveQuote({ quoteId: result.quoteId, requestId: quoteRequestId, signature: signatureAtRequest });
      setRates(result.rates);
      setStatus(`Delivery to ${result.matchedAddress}. Select an option to see your full total.`);
    } catch (error) {
      if (sequence === requestSequence.current) {
        setStatus(error instanceof TypeError
          ? 'Live delivery rates are not connected yet. Please try again later or email avosegamumausi@gmail.com.'
          : error.message);
      }
    } finally {
      if (sequence === requestSequence.current) setCheckingRates(false);
    }
  }

  async function startPayment(event) {
    event.preventDefault();
    if (!activeQuote || !selectedRate || activeQuote.signature !== signature) {
      invalidateRates();
      setStatus('Your address or basket changed. Recheck delivery options before paying.');
      return;
    }

    setSubmitting(true);
    setStatus('Preparing your secure Paystack checkout…');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: activeQuote.requestId,
          quoteId: activeQuote.quoteId,
          rateId: selectedRate.id,
          website: websiteRef.current?.value || '',
          customer,
          items: currentItems(),
        }),
      });
      const result = await response.json().catch(() => ({ error: 'The payment service did not return a valid response.' }));
      if (!response.ok) throw new Error(result.error || 'We could not open secure checkout. Please try again.');

      let paymentUrl;
      try { paymentUrl = new URL(result.paymentUrl); } catch { paymentUrl = null; }
      if (!paymentUrl || paymentUrl.protocol !== 'https:'
        || !(paymentUrl.hostname === 'paystack.com' || paymentUrl.hostname.endsWith('.paystack.com'))) {
        throw new Error('We could not verify the secure payment page. Contact MIDDEY before paying.');
      }

      clearCart();
      setCheckoutOpen(false);
      setConfirmation({ orderNumber: result.orderNumber, paymentUrl: paymentUrl.href });
    } catch (error) {
      setStatus(error instanceof TypeError
        ? 'The order service is not connected yet. Please try again later or email avosegamumausi@gmail.com.'
        : error.message);
    } finally {
      setSubmitting(false);
    }
  }

  const canPay = Boolean(activeQuote && selectedRate && activeQuote.signature === signature && !checkingRates && !submitting);
  const total = selectedRate ? subtotal + Number(selectedRate.fee) : subtotal;
  const orderDescription = cartItems.map(({ product, size, quantity }) => {
    const unitPrice = size === 'bulk' ? product.bulkPricePerLitre : product.prices[size];
    const label = size === 'bulk'
      ? `${quantity.toLocaleString('en-NG')} litres`
      : `${sizeLabels[size]} × ${quantity}`;
    return `${product.title}, ${label} — ${formatMoney(unitPrice * quantity)}`;
  }).join(' · ');

  return (
    <dialog
      ref={dialogRef}
      className="checkout-dialog"
      aria-labelledby="checkout-title"
      onClose={dismissCheckout}
      onCancel={(event) => { if (submitting) event.preventDefault(); }}
    >
      <div className="checkout-head">
        <div><p className="eyebrow">Secure checkout</p><h2 id="checkout-title">Delivery details</h2></div>
        <button className="dialog-close checkout-close" type="button" aria-label="Close checkout" disabled={submitting} onClick={dismissCheckout}>×</button>
      </div>
      <p className="preview-callout">Choose a delivery option priced for your address, then pay securely with Paystack. Delivery options depend on the address and parcel details.</p>
      <div className="checkout-order">{orderDescription}</div>
      <form ref={formRef} className="checkout-form" onSubmit={startPayment}>
        <fieldset className="checkout-fields" disabled={submitting}>
          <label>Full name<input name="name" autoComplete="name" value={customer.name} onChange={updateCustomer} required /></label>
          <div className="form-grid">
            <label>Email address<input name="email" type="email" autoComplete="email" value={customer.email} onChange={updateCustomer} required /></label>
            <label>Phone number<input name="phone" type="tel" autoComplete="tel" value={customer.phone} onChange={updateCustomer} required /></label>
          </div>
          <label>Delivery address<input name="address" autoComplete="street-address" value={customer.address} onChange={updateCustomer} required /></label>
          <div className="form-grid">
            <label>City or town<input name="city" autoComplete="address-level2" value={customer.city} onChange={updateCustomer} required /></label>
            <label>State<input name="state" autoComplete="address-level1" value={customer.state} onChange={updateCustomer} required /></label>
          </div>
          <label>Delivery note <span className="optional-label">Optional</span><textarea name="deliveryNote" rows="2" maxLength="300" value={customer.deliveryNote} onChange={updateCustomer} /></label>
          <label className="honeypot" aria-hidden="true">Leave this field empty<input ref={websiteRef} name="website" tabIndex="-1" autoComplete="off" /></label>
        </fieldset>

        <button className="button button-small rate-submit" type="button" disabled={checkingRates || submitting} onClick={calculateRates}>
          {checkingRates ? 'Checking delivery options…' : 'Show delivery options'}
        </button>

        {rates.length > 0 && (
          <section className="shipping-rates" aria-label="Available delivery options">
            <h3>Choose a delivery option</h3>
            {rates.map((rate) => {
              const location = rate.serviceType === 'dropoff' ? rate.dropoffStation?.address : null;
              const link = location ? stationLink(location) : null;
              return (
                <div className="shipping-rate-group" key={rate.id}>
                  <label className="shipping-rate-option">
                    <input
                      type="radio"
                      name="shippingRate"
                      value={rate.id}
                      checked={selectedRate?.id === rate.id}
                      onChange={() => setSelectedRate(rate)}
                    />
                    <span className="shipping-rate-detail"><strong>{rate.courierName}</strong><small>{rateDetails(rate)}</small></span>
                    <strong className="shipping-rate-fee">{formatMoney(rate.fee)}</strong>
                  </label>
                  {link && <a className="rate-station-link" href={link} target="_blank" rel="noopener noreferrer">Station details</a>}
                </div>
              );
            })}
            {selectedRate && (
              <div className="checkout-total" aria-live="polite">
                <div><span>Products</span><strong>{formatMoney(subtotal)}</strong></div>
                <div><span>Delivery</span><strong>{formatMoney(selectedRate.fee)}</strong></div>
                <div className="grand-total"><span>Total to pay</span><strong>{formatMoney(total)}</strong></div>
              </div>
            )}
          </section>
        )}

        <p className="privacy-note">We’ll use these details to process your request and arrange delivery. See our <Link href="/policies#privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</Link>.</p>
        <p className="checkout-status" role="status" aria-live="polite">{status}</p>
        <button className="button checkout-submit" type="submit" disabled={!canPay}>
          {selectedRate ? `Pay ${formatMoney(total)} with Paystack` : 'Pay securely with Paystack'}
        </button>
      </form>
    </dialog>
  );
}
