'use client';

import { useState } from 'react';
import { useStore } from '../store-context';

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { itemCount, setCartOpen } = useStore();

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="MIDDEY home" onClick={closeMenu}>MIDDEY</a>
        <nav className={`primary-navigation${menuOpen ? ' is-open' : ''}`} id="primary-navigation" aria-label="Main navigation">
          <a href="#shop" onClick={closeMenu}>Shop</a>
          <a href="#story" onClick={closeMenu}>Our story</a>
          <a href="#faq" onClick={closeMenu}>FAQ</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a className="button button-small nav-cta" href="#shop" onClick={closeMenu}>Shop oil</a>
        </nav>
        <div className="header-actions">
          <button className="bag-toggle" type="button" aria-label={`Open shopping bag, ${itemCount} items`} onClick={() => { closeMenu(); setCartOpen(true); }}>
            Bag <span aria-live="polite">{itemCount}</span>
          </button>
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-icon" aria-hidden="true" />
            <span className="sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>
      </header>
    </>
  );
}
