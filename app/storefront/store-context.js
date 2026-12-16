'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const StoreContext = createContext(null);
const CART_STORAGE_KEY = 'middey-cart';

function validCart(source, products) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};

  return Object.fromEntries(Object.entries(source).filter(([key, quantity]) => {
    const [productId, size] = key.split('|');
    const product = products[productId];
    if (!product || !Number.isSafeInteger(quantity)) return false;
    if (size === 'bulk') return quantity >= 101 && quantity <= 10000;
    return Object.hasOwn(product.prices, size) && quantity >= 1 && quantity <= 200;
  }));
}

export function StoreProvider({ children, products, sizeLabels }) {
  const [cart, setCart] = useState({});
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    try {
      setCart(validCart(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || '{}'), products));
    } catch {
      setCart({});
    }
    setCartReady(true);
  }, [products]);

  useEffect(() => {
    if (!cartReady) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // The basket remains usable for this visit if browser storage is unavailable.
    }
  }, [cart, cartReady]);

  const cartItems = useMemo(() => Object.entries(cart).map(([key, quantity]) => {
    const [productId, size] = key.split('|');
    return { key, productId, size, quantity, product: products[productId] };
  }), [cart, products]);

  const subtotal = useMemo(() => cartItems.reduce((sum, item) => {
    const unitPrice = item.size === 'bulk'
      ? item.product.bulkPricePerLitre
      : item.product.prices[item.size];
    return sum + unitPrice * item.quantity;
  }, 0), [cartItems]);

  const itemCount = useMemo(() => cartItems.reduce((sum, item) => (
    sum + (item.size === 'bulk' ? 1 : item.quantity)
  ), 0), [cartItems]);

  function addToCart(productId, size, quantity = 1) {
    const product = products[productId];
    if (!product || !Number.isSafeInteger(quantity) || quantity < 1) return false;
    if (size !== 'bulk' && !Object.hasOwn(product.prices, size)) return false;

    const key = `${productId}|${size}`;
    const max = size === 'bulk' ? 10000 : 200;
    const nextQuantity = (cart[key] || 0) + quantity;
    if (nextQuantity > max) return false;
    setCart((current) => ({ ...current, [key]: (current[key] || 0) + quantity }));
    return true;
  }

  function adjustQuantity(key, change) {
    setCart((current) => {
      const quantity = current[key];
      if (!quantity) return current;
      const minimum = key.endsWith('|bulk') ? 101 : 1;
      const nextQuantity = quantity + change;
      if (nextQuantity < minimum) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      const maximum = key.endsWith('|bulk') ? 10000 : 200;
      if (nextQuantity > maximum) return current;
      return { ...current, [key]: nextQuantity };
    });
  }

  function openCheckout() {
    setCartOpen(false);
    setCheckoutOpen(true);
  }

  const value = {
    products,
    sizeLabels,
    cart,
    cartItems,
    itemCount,
    subtotal,
    cartOpen,
    setCartOpen,
    checkoutOpen,
    setCheckoutOpen,
    confirmation,
    setConfirmation,
    addToCart,
    adjustQuantity,
    clearCart: () => setCart({}),
    openCheckout,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('Store components must be rendered inside StoreProvider.');
  return store;
}
