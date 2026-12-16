import Link from 'next/link';

export function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">MIDDEY Natural Coconut Oil</p>
        <h1 id="hero-title">The goodness<br />of coconut</h1>
        <p className="hero-description">Explore cold-pressed and hot-pressed coconut oil for your home, business, and everyday needs.</p>
        <a className="button" href="#shop">Explore our oils <span aria-hidden="true">↗</span></a>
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
        <h2 id="story-title">Natural goodness,<br />inspired by nature</h2>
        <span className="heading-mark heading-mark-left" aria-hidden="true" />
        <p>Welcome to MIDDEY Natural Coconut Oil, a Nigerian coconut oil brand dedicated to providing quality coconut oil through traditional and modern extraction approaches.</p>
        <p>We offer cold-pressed and hot-pressed coconut oil, giving customers options to suit their preferences and needs. Our focus is on natural coconut oil, dependable service, and a satisfying shopping experience.</p>
        <p>Whether you’re buying for yourself, your household, your business, or in larger quantities, we’re committed to making quality coconut oil accessible. Our promise is simple: natural products, quality service, and customer satisfaction.</p>
      </div>
    </section>
  );
}

const frequentlyAskedQuestions = [
  {
    question: 'What is the difference between cold-pressed and hot-pressed oil?',
    answer: 'Cold-pressed oil is extracted without direct heat during pressing. Hot-pressed oil uses heat during extraction.',
  },
  {
    question: 'What sizes are available?',
    answer: 'We offer sizes from 500 ml through 100 litres, as well as larger bulk quantities priced per litre.',
  },
  {
    question: 'Do you deliver across Nigeria?',
    answer: 'Enter your address at checkout to see the delivery services and prices available for that route. A rate may not be available for every destination or parcel size.',
  },
  {
    question: 'How do I place an order?',
    answer: 'Choose your oil and size, enter delivery details, select an available delivery option, and pay securely with Paystack. We confirm the order after payment is verified.',
    showSupportEmail: true,
  },
  {
    question: 'What if an order arrives damaged or incorrect?',
    answer: 'Email us promptly with your order details and clear photos of the product and packaging so we can review it.',
  },
];

export function FaqSection() {
  return (
    <section className="faq-section section-wrap" id="faq" aria-labelledby="faq-title">
      <div className="faq-intro">
        <p className="eyebrow">A few things you might wonder</p>
        <h2 id="faq-title">Good to know</h2>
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
        <p>Product, delivery, or storage questions? We’d love to hear from you.</p>
        <a className="button button-light" href="mailto:avosegamumausi@gmail.com">avosegamumausi@gmail.com <span aria-hidden="true">↗</span></a>
        <p className="contact-note">Official MIDDEY business email</p>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <a className="footer-wordmark" href="#top">MIDDEY</a>
      <p>Natural coconut oil.</p>
      <nav aria-label="Footer navigation">
        <Link href="/policies#delivery">Delivery</Link>
        <Link href="/policies#returns">Returns &amp; refunds</Link>
        <Link href="/policies#privacy">Privacy</Link>
        <Link href="/policies#terms">Terms</Link>
        <a href="#contact">Contact</a>
      </nav>
      <small>© {new Date().getFullYear()} MIDDEY. A work in progress.</small>
    </footer>
  );
}
