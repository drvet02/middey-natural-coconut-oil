'use client';

import { useStore } from '../store-context';
import useNativeDialog from '../use-native-dialog';

function formatMoney(value) {
  return `₦${Number(value).toLocaleString('en-NG')}`;
}

export default function CartDialog() {
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    itemCount,
    sizeLabels,
    subtotal,
    adjustQuantity,
    openCheckout,
  } = useStore();
  const dialogRef = useNativeDialog(cartOpen);

  return (
    <dialog
      ref={dialogRef}
      className="cart-dialog"
      aria-labelledby="cart-title"
      onClose={() => setCartOpen(false)}
    >
      <div className="cart-head">
        <div><p className="eyebrow">MIDDEY · Your selection</p><h2 id="cart-title">Your bag</h2></div>
        <button className="dialog-close cart-close" type="button" aria-label="Close shopping bag" onClick={() => setCartOpen(false)}>×</button>
      </div>
      <div className="cart-items" aria-live="polite">
        {cartItems.length === 0 ? (
          <p className="cart-empty">Your bag is empty. Add an item to get started.</p>
        ) : cartItems.map(({ key, productId, product, size, quantity }) => {
          const isBulk = size === 'bulk';
          const unitPrice = isBulk ? product.bulkPricePerLitre : product.prices[size];
          const sizeDescription = isBulk
            ? `${formatMoney(unitPrice)} per litre · ${quantity.toLocaleString('en-NG')} litres`
            : `${sizeLabels[size]} · ${formatMoney(unitPrice)} each`;
          const unitLabel = isBulk ? 'litre' : sizeLabels[size];
          const maximum = isBulk ? 10000 : 200;

          return (
            <article className="cart-row" key={key}>
              <div>
                <h3>{product.title}</h3>
                <p>{sizeDescription}</p>
              </div>
              <div className="quantity-controls" aria-label={`${product.title} quantity controls`}>
                <button
                  type="button"
                  aria-label={isBulk ? `Remove one litre from ${product.title}` : `Remove one ${product.title}, ${unitLabel}`}
                  onClick={() => adjustQuantity(key, -1)}
                >−</button>
                <span>{isBulk ? `${quantity.toLocaleString('en-NG')} L` : quantity}</span>
                <button
                  type="button"
                  aria-label={isBulk ? `Add one litre to ${product.title}` : `Add one ${product.title}, ${unitLabel}`}
                  disabled={quantity >= maximum}
                  onClick={() => adjustQuantity(key, 1)}
                >+</button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="cart-foot">
        <div className="cart-subtotal"><span>Product subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
        <p>Enter your address at checkout to see available delivery options and fees. Your full total is shown before payment.</p>
        <button className="button checkout-button" type="button" disabled={itemCount === 0} onClick={openCheckout}>Continue to checkout</button>
        <button className="cart-continue" type="button" onClick={() => setCartOpen(false)}>Continue browsing</button>
      </div>
    </dialog>
  );
}
