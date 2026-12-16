import Link from 'next/link';

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">MIDDEY Natural Coconut Oil</p>
        <h1 id="hero-title">The goodness<br />of coconut</h1>
        <p className="hero-description">Choose cold-pressed or hot-pressed coconut oil in sizes for home, business, and bulk orders.</p>
        <a className="button" href="#shop">Shop coconut oil <span aria-hidden="true">↗</span></a>
      </div>
      <div className="hero-image" role="img" aria-label="A glass jar of coconut oil beside fresh coconut" />
      <span className="hero-note">From coconut to home</span>
    </section>
  );
}

export function StorySection() {
  return (
    <section className="story-section section-wrap" id="story" aria-labelledby="story-title">
      <div className="story-image" role="img" aria-label="Fresh coconut on a warm natural surface" />
      <div className="story-copy">
        <p className="eyebrow">Our story</p>
        <h2 id="story-title">Coconut oil for<br />everyday needs</h2>
        <span className="heading-mark heading-mark-left" aria-hidden="true" />
        <p>MIDDEY is a Nigerian brand offering cold-pressed and hot-pressed coconut oil for homes, businesses, and bulk buyers.</p>
        <p>Choose from sizes ranging from 500 ml to 100 litres, with larger orders priced per litre. We aim to make ordering straightforward, with product prices shown upfront and available delivery options displayed before payment.</p>
      </div>
    </section>
  );
}

const frequentlyAskedQuestions = [
  {
    question: 'How do cold-pressed and hot-pressed oils differ?',
    answer: 'They use different pressing methods. For details about MIDDEY’s production process, please contact us before ordering.',
  },
  {
    question: 'What sizes do you offer?',
    answer: 'Choose from 500 ml, 1, 5, 10, 25, 50, and 100 litres. Orders above 100 litres are priced per litre.',
  },
  {
    question: 'Can you deliver to my area?',
    answer: 'Enter your address at checkout to see available courier services and prices. Availability may vary by destination and parcel size.',
  },
  {
    question: 'How do I place an order?',
    answer: 'Choose your oil and size, enter your delivery details, select an available courier option, and pay securely with Paystack. Your order is confirmed once payment is verified.',
    showSupportEmail: true,
  },
  {
    question: 'What if an order arrives damaged or incorrect?',
    answer: 'Email us promptly with your order number, a description of the issue, and clear photos of the product and packaging so we can review it.',
  },
];

export function FaqSection() {
  return (
    <section className="faq-section section-wrap" id="faq" aria-labelledby="faq-title">
      <div className="faq-intro">
        <p className="eyebrow">Need a hand?</p>
        <h2 id="faq-title">Frequently asked questions</h2>
      </div>
      <div className="faq-list">
        {frequentlyAskedQuestions.map(({ question, answer, showSupportEmail }) => (
          <details key={question}>
            <summary>{question}<span aria-hidden="true">+</span></summary>
            <p>{answer}{showSupportEmail && <> For help, email <a href="mailto:avosegamumausi@gmail.com">avosegamumausi@gmail.com</a>.</>}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ContactSection() {
  return (
    <section className="contact-section" id="contact" aria-labelledby="contact-title">
      <div className="contact-inner">
        <p className="eyebrow">We’re happy to help</p>
        <h2 id="contact-title">Questions?</h2>
        <p>Questions about a product, order, or delivery? Email our team and we’ll be happy to help.</p>
        <a className="button button-light" href="mailto:avosegamumausi@gmail.com">Email MIDDEY <span aria-hidden="true">↗</span></a>
        <p className="contact-note">avosegamumausi@gmail.com</p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <a className="footer-wordmark" href="#top">MIDDEY</a>
      <p>Cold-pressed and hot-pressed coconut oil.</p>
      <nav aria-label="Footer navigation">
        <Link href="/policies#delivery">Delivery</Link>
        <Link href="/policies#returns">Returns &amp; refunds</Link>
        <Link href="/policies#privacy">Privacy</Link>
        <Link href="/policies#terms">Terms</Link>
        <a href="#contact">Contact</a>
      </nav>
      <small>© {new Date().getFullYear()} MIDDEY Natural Coconut Oil.</small>
    </footer>
  );
}
