import './globals.css';

export const metadata = {
  title: 'TraceFlow — War Room',
  description: 'AI-Powered API Observability & Incident Response Platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">{children}</body>
    </html>
  );
}

