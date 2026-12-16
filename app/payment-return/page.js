import PaymentCheck from './payment-check';

export const metadata = {
  title: 'Payment confirmation — MIDDEY',
  robots: { index: false, follow: false },
};

export default function PaymentReturnPage() {
  return <PaymentCheck />;
}
