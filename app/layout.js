import '../styles.css';

export const metadata = {
  title: 'MIDDEY Natural Coconut Oil',
  description: 'Explore cold-pressed and hot-pressed coconut oil from MIDDEY Natural Coconut Oil.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
