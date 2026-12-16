import OrderDesk from './order-desk';

export const metadata = {
  title: 'MIDDEY Order Desk',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <OrderDesk />;
}
