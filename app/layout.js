import '../styles.css';

export const metadata = {
  title: 'MIDDEY Natural Coconut Oil',
  description: 'Shop MIDDEY cold-pressed and hot-pressed coconut oil in sizes for home, business, and bulk orders. View delivery options at checkout.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
