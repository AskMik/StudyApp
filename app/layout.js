import './globals.css';
import './status.css';

export const metadata = {
  title: 'StudySprint — Make it stick',
  description: 'A small, local-first flashcard app with five-box Leitner study.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
