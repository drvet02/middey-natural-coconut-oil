'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function PolicyNavigation() {
  const [isOpen, setIsOpen] = useState(false);

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="MIDDEY home">MIDDEY</Link>
      <button className="menu-toggle" type="button" aria-expanded={isOpen} aria-controls="primary-navigation" onClick={() => setIsOpen((open) => !open)}>
        <span className="menu-icon" aria-hidden="true" /><span className="sr-only">{isOpen ? 'Close menu' : 'Open menu'}</span>
      </button>
      <nav className={`primary-navigation${isOpen ? ' is-open' : ''}`} id="primary-navigation" aria-label="Main navigation">
        <Link href="/#shop" onClick={closeMenu}>Shop</Link><Link href="/#story" onClick={closeMenu}>Our story</Link><Link href="/#faq" onClick={closeMenu}>FAQ</Link><Link href="/#contact" onClick={closeMenu}>Contact</Link>
        <Link className="button button-small nav-cta" href="/#shop" onClick={closeMenu}>Shop oil</Link>
      </nav>
    </header>
  );
}
