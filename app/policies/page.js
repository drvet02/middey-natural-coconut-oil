import Link from 'next/link';
import PolicyNavigation from './policy-navigation';

export const metadata = {
  title: 'Customer Guide & Policies — MIDDEY',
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
          <p>At MIDDEY Natural Coconut Oil, we aim to ensure that every order is properly handled and delivered to the customer.</p>
          <h3>Delivery locations</h3>
          <p>MIDDEY aims to serve customers across Nigeria. Enter your address at checkout to see the courier services currently available for that route and parcel. If checkout cannot return an option for your address, email us and we will check whether another arrangement is possible.</p>
          <h3>Delivery charges</h3>
          <p>Delivery charges depend on the destination, parcel details, and courier service. Checkout displays the available delivery options and the selected fee before you pay. Special arrangements outside those options may have a separate charge, which we will communicate before proceeding.</p>
          <h3>Delivery timelines</h3>
          <p>Timelines may vary based on destination, order volume, and logistics availability. We will notify customers if an unexpected delay occurs.</p>
          <h3>Customer responsibilities</h3>
          <ul><li>Provide an accurate delivery address and contact information.</li><li>Ensure someone is available to receive the order.</li><li>Check that the correct product and quantity have been ordered.</li><li>Inspect the package on receipt and promptly report visible damage or discrepancies.</li></ul>
          <h3>Failed delivery and bulk orders</h3>
          <p>If delivery cannot be completed because of an incorrect address, an unavailable recipient, or other circumstances attributable to the customer, additional arrangements or charges may apply. We will communicate these before proceeding. Larger orders use the listed per-litre product price, while delivery options depend on the parcel details and available courier services.</p>
          <p>For delivery enquiries, email <EmailLink />.</p>
        </section>

        <section className="policy-section" id="returns">
          <p className="eyebrow">If something isn’t right</p><h2>Returns, refunds &amp; exchanges</h2>
          <p>Customer satisfaction matters to us. We take care to process orders accurately and supply products in good condition. We are committed to addressing genuine complaints fairly.</p>
          <h3>Damaged, defective, or incorrect products</h3>
          <p>If an order arrives damaged, leaking, defective, unsuitable, or different from what you ordered, contact us promptly. Include your order number or proof of purchase, a description of the issue, and clear photographs or videos of the product and packaging where available. We will review the complaint and arrange an appropriate resolution, which may include a replacement, refund, or another remedy as required by applicable law. Where an error is attributable to MIDDEY, we will arrange an appropriate correction at no additional cost.</p>
          <h3>Change of mind and sealed packaging</h3>
          <p>Please contact us as soon as possible if you want to cancel. Requests will be considered based on whether the order has been processed, packaged, or dispatched, and applicable consumer rights. For hygiene and product-safety reasons, opened or used products may need additional assessment before a return can be accepted. This does not affect legal rights where a product is defective, damaged, incorrectly supplied, or does not meet its description.</p>
          <h3>Refund processing</h3>
          <p>Where a refund is approved or legally required, we will communicate the arrangement and process it through an appropriate payment channel. The time for funds to appear may depend on the payment provider or financial institution.</p>
          <h3>Request help</h3>
          <p>Email <EmailLink /> with your order details and a description of the issue. We may investigate reported issues, but nothing in this policy removes or limits rights provided by applicable Nigerian consumer-protection laws.</p>
        </section>

        <section className="policy-section" id="privacy">
          <p className="eyebrow">Your information</p><h2>Privacy policy</h2>
          <p><strong>Effective date: 14 December 2026</strong></p>
          <p>MIDDEY Natural Coconut Oil respects your privacy and is committed to handling personal information responsibly. This policy explains information we may collect when you visit our website, place an order, or contact us.</p>
          <h3>Information we collect and how we use it</h3>
          <p>We may collect your name, phone number, email address, delivery address, order details and purchase history, and payment confirmation or transaction references. We use information reasonably necessary to process and confirm orders, arrange delivery, provide order updates and customer support, respond to complaints, maintain business records, and meet legal obligations.</p>
          <h3>Sharing and payment information</h3>
          <p>We do not sell customer personal information. We may share relevant information with authorised service providers when needed to fulfil an order, such as delivery details with a delivery provider, or when required by law. Payments may be handled by the payment provider shown at checkout. MIDDEY will not ask you to disclose your banking password, PIN, or one-time password.</p>
          <h3>Protection, retention, and your rights</h3>
          <p>We take reasonable steps to protect information from unauthorised access, disclosure, alteration, or misuse, and limit access to people who need it for legitimate business purposes. Information may be retained as reasonably necessary to fulfil these purposes, maintain business records, and comply with legal obligations. Subject to applicable law, you may request access, correction, or deletion, object to certain processing, withdraw consent where applicable, or raise concerns about how your information is handled.</p>
          <h3>Cookies, external links, and changes</h3>
          <p>Our website or service providers may use cookies or similar technologies for site functionality, user experience, and usage insights. Where required, information and consent options will be provided. External websites have their own privacy practices. We may update this policy as our operations, website, or legal requirements change; updates will be published here with a revised effective date.</p>
          <p>For privacy questions or requests, contact <EmailLink />. This policy is intended to operate in accordance with applicable Nigerian data-protection requirements, including the Nigeria Data Protection Act 2023.</p>
        </section>

        <section className="policy-section" id="terms">
          <p className="eyebrow">Using this website</p><h2>Terms &amp; conditions</h2>
          <p>These terms govern your use of the MIDDEY Natural Coconut Oil website and purchases from our business. By using the website or placing an order, you agree to the applicable terms below.</p>
          <h3>Products and prices</h3>
          <p>We offer cold-pressed and hot-pressed coconut oil in the sizes and packaging displayed on the website. We aim to keep product descriptions, images, sizes, and prices accurate. Prices are shown in Nigerian Naira unless otherwise stated and may change. The product prices and delivery fee shown in checkout form the amount submitted to Paystack. An order is confirmed after payment is verified.</p>
          <h3>Orders and payment</h3>
          <p>Customers are responsible for providing accurate information. We may contact customers to clarify order or delivery details. If an order cannot be fulfilled, we will notify the customer and handle any payment received appropriately. Use only payment methods officially provided at checkout or communicated by authorised MIDDEY representatives. An order is treated as paid only after payment is verified. Do not pay unauthorised personal accounts or respond to suspicious payment requests.</p>
          <h3>Delivery, inspection, cancellations, and refunds</h3>
          <p>Delivery availability, charges, and estimated timelines depend on destination, order quantity, and logistics arrangements. Customers must provide accurate delivery information. Please inspect orders on delivery and promptly report incorrect, damaged, leaking, or defective products through our official contact channel. Cancellations, returns, and refunds are handled under the published Returns, Refunds and Exchanges Policy and applicable Nigerian consumer-protection laws. Nothing in these terms excludes rights provided by law.</p>
          <h3>Website use and intellectual property</h3>
          <p>Do not use the website for unlawful activity, submit false or misleading order information, interfere with website functionality, or compromise its security or availability. The MIDDEY name, logo, original site content, product photographs, and other original brand materials are protected by applicable intellectual-property laws and may not be used commercially without authorisation.</p>
          <h3>Liability, changes, and governing law</h3>
          <p>MIDDEY will address genuine product and order complaints fairly and in accordance with applicable law. Nothing in these terms limits liability or customer rights where such limitation is prohibited by law. We may update these terms to reflect changes in business operations, website functionality, or legal requirements. These terms are governed by the laws of the Federal Republic of Nigeria, subject to applicable consumer-protection and other legal requirements.</p>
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
