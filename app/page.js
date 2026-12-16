import SiteHeader from './storefront/components/site-header';
import ProductGrid from './storefront/components/product-grid';
import CartDialog from './storefront/components/cart-dialog';
import CheckoutDialog from './storefront/components/checkout-dialog';
import ConfirmationDialog from './storefront/components/confirmation-dialog';
import { StoreProvider } from './storefront/store-context';
import { ContactSection, FaqSection, Footer, Hero, StorySection } from './storefront/page-sections';

export const metadata = {
  title: 'MIDDEY Natural Coconut Oil',
  description: 'Explore cold-pressed and hot-pressed coconut oil for home, business, and everyday needs.',
};

const catalog = require('../lib/catalog-data');

export default function HomePage() {
  return (
    <StoreProvider products={catalog.products} sizeLabels={catalog.sizes}>
      <SiteHeader />
      <main id="main">
        <Hero />
        <ProductGrid />
        <StorySection />
        <FaqSection />
        <ContactSection />
      </main>
      <Footer />
      <CartDialog />
      <CheckoutDialog />
      <ConfirmationDialog />
    </StoreProvider>
  );
}
