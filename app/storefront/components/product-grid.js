'use client';

import { useRef, useState } from 'react';
import { useStore } from '../store-context';
import useNativeDialog from '../use-native-dialog';

function formatMoney(value) {
  return `₦${Number(value).toLocaleString('en-NG')}`;
}

function ProductCard({ productId, product, sizeLabels, imageClass }) {
  const [size, setSize] = useState('500ml');
  const [bulkLitres, setBulkLitres] = useState('101');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [justAdded, setJustAdded] = useState(false);
  const bulkInputRef = useRef(null);
  const detailsRef = useNativeDialog(detailsOpen);
  const { addToCart } = useStore();
  const isBulk = size === 'bulk';
  const unitPrice = isBulk ? product.bulkPricePerLitre : product.prices[size];
  const priceText = isBulk ? `${formatMoney(unitPrice)} per litre` : formatMoney(unitPrice);

  function addSelection() {
    const quantity = isBulk ? Number(bulkLitres) : 1;
    if (isBulk && !bulkInputRef.current?.reportValidity()) return;
    const added = addToCart(productId, size, quantity);
    if (!added) {
      setFeedback(isBulk
        ? 'The maximum online bulk order is 10,000 litres.'
        : 'The maximum online quantity for this size is 200.');
      if (isBulk && bulkInputRef.current) {
        bulkInputRef.current.setCustomValidity('The maximum online bulk order is 10,000 litres.');
        bulkInputRef.current.reportValidity();
        bulkInputRef.current.setCustomValidity('');
      }
      return;
    }
    setFeedback('Added to your bag.');
    setJustAdded(true);
    window.setTimeout(() => {
      setFeedback('');
      setJustAdded(false);
    }, 1600);
  }

  const detailNote = isBulk
    ? `${sizeLabels[size]} · ${formatMoney(unitPrice)} per litre, from 101 litres.`
    : `${sizeLabels[size]} · ${formatMoney(unitPrice)}`;

  return (
    <article className="product-card" id={`product-${productId}`}>
      <button
        className={`product-image ${imageClass}`}
        type="button"
        aria-label={`View ${product.title} details`}
        onClick={() => setDetailsOpen(true)}
      />
      <div className="product-info">
        <h3><button className="product-title-button" type="button" onClick={() => setDetailsOpen(true)}>{product.title}</button></h3>
        <p className="product-description">{product.description}</p>
        <label className="size-picker">
          Choose a size
          <select value={size} onChange={(event) => setSize(event.target.value)} aria-label={`Choose ${product.title} size`}>
            {Object.entries(sizeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {isBulk && (
          <label className="bulk-quantity">
            Enter litres (101–10,000)
            <input
              ref={bulkInputRef}
              type="number"
              min="101"
              max="10000"
              step="1"
              value={bulkLitres}
              onChange={(event) => setBulkLitres(event.target.value)}
              inputMode="numeric"
              required
            />
          </label>
        )}
        <p className="price-current">{priceText}</p>
        <button className="button button-small add-button" type="button" onClick={addSelection}>{justAdded ? 'Added to bag' : 'Add to bag'}</button>
        <p className="product-feedback" aria-live="polite">{feedback}</p>
        <button className="text-link product-details-link" type="button" onClick={() => setDetailsOpen(true)}>
          Product details <span aria-hidden="true">↗</span>
        </button>
      </div>

      <dialog
        ref={detailsRef}
        className="product-dialog"
        aria-labelledby={`details-${productId}-title`}
        onClose={() => setDetailsOpen(false)}
      >
        <form method="dialog"><button className="dialog-close" aria-label="Close product details">×</button></form>
        <p className="eyebrow">MIDDEY · Product details</p>
        <h2 id={`details-${productId}-title`}>{product.title}</h2>
        <p className="dialog-copy">{product.description}</p>
        <p className="dialog-note">{detailNote}</p>
        <button className="button dialog-done" type="button" onClick={() => setDetailsOpen(false)}>Back to our oils</button>
      </dialog>
    </article>
  );
}

export default function ProductGrid() {
  const { products, sizeLabels } = useStore();

  return (
    <section className="shop-section section-wrap" id="shop" aria-labelledby="shop-title">
      <div className="section-heading">
        <p className="eyebrow">Two ways to enjoy coconut oil</p>
        <h2 id="shop-title">Explore our oils</h2>
        <span className="heading-mark" aria-hidden="true" />
      </div>
      <div className="product-grid">
        <ProductCard productId="cold" product={products.cold} sizeLabels={sizeLabels} imageClass="product-image-one" />
        <ProductCard productId="hot" product={products.hot} sizeLabels={sizeLabels} imageClass="product-image-two" />
      </div>
      <p className="preview-note">
        Prices are provisional and can be updated. Large orders use provisional per-litre pricing. Package weights and dimensions are estimates until confirmed against MIDDEY’s actual containers. Please confirm the extraction descriptions before publishing.
      </p>
    </section>
  );
}
