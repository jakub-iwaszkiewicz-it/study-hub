import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {title:'Study Hub | JAKEN',description:'Independent Java and mathematics learning prototype with synthetic examples.'};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pl"
      className="dark"
      suppressHydrationWarning
    >
      <body
        className="font-sans antialiased bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
