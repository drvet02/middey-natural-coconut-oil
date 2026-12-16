'use client';

import { useEffect } from 'react';
import { useStore } from '../store-context';
import useNativeDialog from '../use-native-dialog';

export default function ConfirmationDialog() {
  const { confirmation, setConfirmation } = useStore();
  const open = Boolean(confirmation);
  const dialogRef = useNativeDialog(open);

  useEffect(() => {
    if (!confirmation?.paymentUrl) return undefined;
    const timer = window.setTimeout(() => window.location.assign(confirmation.paymentUrl), 500);
    return () => window.clearTimeout(timer);
  }, [confirmation]);

  return (
    <dialog
      ref={dialogRef}
      className="confirmation-dialog"
      aria-labelledby="confirmation-title"
      onClose={() => setConfirmation(null)}
    >
      <p className="eyebrow">Payment started</p>
      <h2 id="confirmation-title">Opening secure checkout</h2>
      <p>Your order reference is <strong>{confirmation?.orderNumber}</strong>.</p>
      <p className="preview-callout">Your order is saved. You are being redirected to Paystack to complete payment.</p>
      {confirmation?.paymentUrl && <a className="button" href={confirmation.paymentUrl}>Continue to Paystack</a>}
      <button className="cart-continue confirmation-back" type="button" onClick={() => setConfirmation(null)}>Back to the shop</button>
    </dialog>
  );
}
