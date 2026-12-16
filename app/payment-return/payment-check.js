'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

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

export default function PaymentCheck() {
  const [reference, setReference] = useState(null);
  const [message, setMessage] = useState('We’re checking your payment with Paystack. This may take a moment.');
  const [orderNumber, setOrderNumber] = useState('');
  const [paymentUrl, setPaymentUrl] = useState(null);
  const [paid, setPaid] = useState(false);
  const [checking, setChecking] = useState(false);
  const initialCheckStarted = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReference(params.get('reference') || '');
  }, []);

  async function checkPayment(referenceToCheck = reference) {
    if (!referenceToCheck) {
      setMessage('We couldn’t find a payment reference. If you completed payment, contact MIDDEY and include your order reference.');
      return;
    }

    setChecking(true);
    setPaid(false);
    setPaymentUrl(null);
    setMessage('Checking your payment with Paystack…');
    try {
      const response = await fetch(`/api/payment-status?reference=${encodeURIComponent(referenceToCheck)}`, { cache: 'no-store' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Payment status could not be checked.');
      setOrderNumber(result.orderNumber || '');
      if (result.paid) {
        setPaid(true);
        setMessage('Payment confirmed. We’re preparing your order. A receipt will be sent to your email. Contact MIDDEY if it doesn’t arrive.');
      } else {
        setMessage('Paystack hasn’t confirmed your payment yet. You can return to checkout or check again shortly. Please don’t start a second payment.');
        setPaymentUrl(safePaystackUrl(result.paymentUrl));
      }
    } catch (error) {
      setMessage(error.message || 'We couldn’t check your payment. Please try again shortly.');
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (reference === null) return;
    if (!reference) {
      setMessage('We couldn’t find a payment reference. If you completed payment, contact MIDDEY and include your order reference.');
      return;
    }
    if (initialCheckStarted.current) return;
    initialCheckStarted.current = true;
    checkPayment(reference);
  // Run the first check when the URL reference is read.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference]);

  return (
    <>
      <header className="site-header">
        <Link className="wordmark" href="/">MIDDEY</Link>
      </header>
      <main className="payment-result">
        <p className="eyebrow">MIDDEY · Secure checkout</p>
        <h1>Confirming your payment</h1>
        <p role="status" aria-live="polite">{message}</p>
        {orderNumber && <p className="payment-order">Order {orderNumber}</p>}
        {!paid && paymentUrl && <a className="button" href={paymentUrl}>Continue to secure payment</a>}
        {reference && !paid && <button className="button" id="payment-retry" type="button" onClick={() => checkPayment()} disabled={checking}>{checking ? 'Checking…' : 'Check again'}</button>}
        <Link className="text-link" href="/">Return to the store</Link>
      </main>
    </>
  );
}
