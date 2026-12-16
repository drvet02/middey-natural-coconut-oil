import Link from 'next/link';
import PolicyNavigation from './policy-navigation';

export const metadata = {
  title: 'Customer Guide and Policies — MIDDEY',
  description: 'MIDDEY Natural Coconut Oil delivery, returns, privacy, and website terms.',
};

const email = 'avosegamumausi@gmail.com';

function EmailLink({ children = email }) {
  return <a href={`mailto:${email}`}>{children}</a>;
}

export default function PoliciesPage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <PolicyNavigation />
      <main className="policy-content" id="main">
        <div className="policy-intro">
          <p className="eyebrow">MIDDEY Natural Coconut Oil</p>
          <h1>Customer guide &amp; policies</h1>
          <p>Information about orders, delivery, returns, privacy, and using our website.</p>
          <nav className="policy-contents" aria-label="On this page">
            <a href="#delivery">Delivery</a><a href="#returns">Returns &amp; refunds</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a>
          </nav>
        </div>

        <section className="policy-section" id="delivery">
          <p className="eyebrow">Getting your order</p><h2>Delivery policy</h2>
          <p>We take care to process every order accurately and arrange delivery to the address provided.</p>
          <h3>Delivery locations</h3>
          <p>We aim to serve customers across Nigeria. Enter your address at checkout to see the courier services and prices available for your destination and parcel. Availability may vary by route and parcel size. If no option appears, contact us to discuss possible alternatives.</p>
          <h3>Delivery charges</h3>
          <p>Delivery charges depend on your destination, parcel details, and courier service. Checkout shows the available options and selected fee before payment. Special arrangements may incur an additional charge; we will confirm any extra cost before proceeding.</p>
          <h3>Delivery timelines</h3>
          <p>Delivery times vary by destination, order volume, and courier availability. We will contact you if an unexpected delay affects your order.</p>
          <h3>Customer responsibilities</h3>
          <ul><li>Provide a complete delivery address and accurate contact details.</li><li>Make sure someone is available to receive the order.</li><li>Check that you selected the correct products and quantities.</li><li>Inspect the parcel on arrival and promptly report visible damage or discrepancies.</li></ul>
          <h3>Failed delivery and bulk orders</h3>
          <p>If delivery cannot be completed because of an incorrect address, an unavailable recipient, or another circumstance attributable to the customer, additional arrangements or charges may apply. We will discuss these with you before proceeding. Orders above 100 litres use the listed per-litre product price. Delivery options depend on parcel details and courier availability.</p>
          <p>For delivery enquiries, email <EmailLink />.</p>
        </section>

        <section className="policy-section" id="returns">
          <p className="eyebrow">If something isn’t right</p><h2>Returns, refunds and exchanges</h2>
          <p>We take care to process orders accurately and supply products in good condition. We aim to review genuine complaints fairly and resolve them promptly.</p>
          <h3>Damaged, defective, or incorrect products</h3>
          <p>If your order arrives damaged, leaking, defective, or different from what you ordered, contact us as soon as possible. Include your order number or proof of purchase, a brief description of the issue, and clear photos or videos of the product and packaging where available. We will review your complaint and arrange an appropriate resolution, which may include a replacement, refund, or another remedy required by law. If the issue is attributable to MIDDEY, we will correct it at no additional cost.</p>
          <h3>Change of mind and sealed packaging</h3>
          <p>Contact us as soon as possible if you wish to cancel. We will consider your request based on whether the order has been processed, packed, or dispatched, and in line with applicable consumer rights. For hygiene and product-safety reasons, opened or used products may need additional assessment before a return can be accepted. This does not affect your legal rights if a product is defective, damaged, incorrectly supplied, or does not match its description.</p>
          <h3>Refund processing</h3>
          <p>If a refund is approved or required by law, we will confirm how it will be processed. The time for funds to appear may depend on the payment provider or financial institution.</p>
          <h3>Request help</h3>
          <p>Email <EmailLink /> with your order details and a description of the issue. We may review reported issues, but this policy does not remove or limit any rights provided by applicable Nigerian consumer-protection laws.</p>
        </section>

        <section className="policy-section" id="privacy">
          <p className="eyebrow">Your information</p><h2>Privacy policy</h2>
          <p><strong>Effective date: 14 December 2026</strong></p>
          <p>MIDDEY Natural Coconut Oil respects your privacy and handles personal information responsibly. This policy explains what information we may collect when you visit our website, place an order, or contact us.</p>
          <h3>Information we collect and how we use it</h3>
          <p>We may collect your name, phone number, email address, delivery address, order details, purchase history, and payment confirmation or transaction references. We use this information as needed to process and confirm orders, arrange delivery, provide updates and customer support, respond to complaints, maintain business records, and meet legal obligations.</p>
          <h3>Sharing and payment information</h3>
          <p>We do not sell customer personal information. We may share relevant information with authorised service providers to fulfil an order, such as delivery details with a courier, or disclose it when required by law. Payments are handled by the payment provider shown at checkout. MIDDEY will never ask you to share your banking password, PIN, or one-time password.</p>
          <h3>Protection, retention, and your rights</h3>
          <p>We take reasonable steps to protect your information from unauthorised access, disclosure, alteration, or misuse. Access is limited to people who need the information for legitimate business purposes. We may retain information as needed to fulfil these purposes, maintain business records, and meet legal obligations. Subject to applicable law, you may request access, correction, or deletion; object to certain processing; withdraw consent where applicable; or raise a concern about how we handle your information.</p>
          <h3>Cookies, external links, and changes</h3>
          <p>Our website or service providers may use cookies or similar technologies to support site functionality, improve the user experience, or understand site usage. Where required, we will provide information and consent options. External websites have their own privacy practices. We may update this policy as our operations, website, or legal requirements change. Updates will appear here with a revised effective date.</p>
          <p>For privacy questions or requests, contact <EmailLink />. This policy is intended to operate in accordance with applicable Nigerian data-protection requirements, including the Nigeria Data Protection Act 2023.</p>
        </section>

        <section className="policy-section" id="terms">
          <p className="eyebrow">Using this website</p><h2>Terms &amp; conditions</h2>
          <p>These terms apply to your use of the MIDDEY Natural Coconut Oil website and purchases from our business. By using the website or placing an order, you agree to these terms.</p>
          <h3>Products and prices</h3>
          <p>We offer cold-pressed and hot-pressed coconut oil in the sizes and packaging shown on the website. We aim to keep product descriptions, images, sizes, and prices accurate. Prices are shown in Nigerian naira unless stated otherwise and may change. The product prices and delivery fee shown at checkout are the amount submitted to Paystack. An order is confirmed once payment is verified.</p>
          <h3>Orders and payment</h3>
          <p>You are responsible for providing accurate order information. We may contact you to clarify order or delivery details. If we cannot fulfil an order, we will notify you and handle any payment received appropriately. Use only the payment methods provided at checkout or communicated by authorised MIDDEY representatives. An order is treated as paid only after payment is verified. Do not pay unauthorised personal accounts or respond to suspicious payment requests.</p>
          <h3>Delivery, inspection, cancellations, and refunds</h3>
          <p>Delivery availability, charges, and estimated times depend on the destination, order quantity, and courier arrangements. You must provide accurate delivery information. Inspect your order on arrival and promptly report any incorrect, damaged, leaking, or defective products through our official contact channel. Cancellations, returns, and refunds are handled under our Returns, Refunds and Exchanges Policy and applicable Nigerian consumer-protection laws. Nothing in these terms excludes rights provided by law.</p>
          <h3>Website use and intellectual property</h3>
          <p>Do not use the website for unlawful activity, submit false or misleading order information, interfere with its functionality, or compromise its security or availability. The MIDDEY name, logo, original website content, product photographs, and other original brand materials are protected by applicable intellectual-property laws and may not be used commercially without authorisation.</p>
          <h3>Liability, changes, and governing law</h3>
          <p>We will address genuine product and order complaints fairly and in accordance with applicable law. Nothing in these terms limits liability or customer rights where such a limitation is prohibited by law. We may update these terms to reflect changes to our operations, website, or legal requirements. These terms are governed by the laws of the Federal Republic of Nigeria, subject to applicable consumer-protection and other legal requirements.</p>
          <p>For questions about these terms, orders, or products, email <EmailLink />.</p>
        </section>
      </main>
      <footer className="site-footer">
        <Link className="footer-wordmark" href="/">MIDDEY</Link><p>Natural coconut oil.</p>
        <nav aria-label="Policy page navigation"><Link href="/#shop">Shop</Link><Link href="/#faq">FAQ</Link><Link href="/#contact">Contact</Link><a href="#delivery">Delivery</a><a href="#returns">Returns</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a></nav>
        <small>© 2026 MIDDEY Natural Coconut Oil</small>
      </footer>
    </>
  );
}
