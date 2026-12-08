import type { Metadata } from "next";
import "./globals.css";
import { BRAND } from '../lib/brand';

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.site), // link previews (og:image) need the full web address
  openGraph: { siteName: BRAND.name, type: 'website' },
  title: `${BRAND.name} · ${BRAND.tagline}`,
  description: `${BRAND.name}: Only Pay for what You Owe. Scan the bill, tap what you had, pay your share on UPI.`,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}