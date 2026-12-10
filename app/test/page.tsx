import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { BRAND } from '../../lib/brand';

// 📲 Tester page: one tap opens the latest test app in Expo Go (no QR scanning on the same phone).
// On a laptop it shows the QR to scan with the phone camera. Not listed on Google.
const EXPO_LINK = 'exp://u.expo.dev/2f9b885c-d61f-4d94-8cdd-baba307c7f4a?channel-name=preview&runtime-version=exposdk:58.0.0';

export const metadata: Metadata = {
  title: `Test the app · ${BRAND.name}`,
  description: `Open the ${BRAND.name} test app in Expo Go.`,
  robots: { index: false, follow: false },
};

export default async function Page() {
  const svg = await QRCode.toString(EXPO_LINK, { type: 'svg', margin: 1, color: { dark: '#000000', light: '#ffffff' } });
  return (
    <main style={S.page}>
      <div style={S.card}>
        <p style={S.kicker}>📲 {BRAND.upper} · TESTERS</p>
        <h1 style={S.h1}>Open the test app</h1>
        <ol style={S.ol}>
          <li>Install <b>Expo Go</b> from the App Store or Play Store.</li>
          <li>Open Expo Go → profile icon (top right) → sign in with the account you were invited with.</li>
          <li>Come back here and tap the button.</li>
        </ol>
        <a href={EXPO_LINK} style={S.primary} data-testid="open-expo">Open in Expo Go</a>
        <p style={S.p}>On a laptop? Scan this with your phone camera:</p>
        <div style={S.qr} dangerouslySetInnerHTML={{ __html: svg }} />
        <p style={S.small}>
          Seeing &ldquo;requires authentication&rdquo;? You&rsquo;re signed out of Expo Go, or opened an old link from
          &ldquo;Recently opened&rdquo;. Remove the old one and tap the button again.
        </p>
      </div>
    </main>
  );
}

const S: Record<string, CSSProperties> = {
  page: { minHeight: '100vh', background: '#160A2B', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 440, background: '#211238', border: '1px solid #3A2560', borderRadius: 20, padding: 24, color: '#F4EEFF' },
  kicker: { color: '#C4B5FD', fontSize: 12, fontWeight: 700, letterSpacing: 1.2 },
  h1: { fontSize: 26, fontWeight: 800, margin: '6px 0 12px' },
  ol: { color: '#D8CCF3', fontSize: 15, lineHeight: 1.6, margin: '6px 0 6px 20px', padding: 0 },
  primary: { display: 'block', textAlign: 'center', background: '#8B5CF6', color: '#fff', borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 800, marginTop: 16, textDecoration: 'none' },
  p: { color: '#D8CCF3', fontSize: 14, lineHeight: 1.5, margin: '18px 0 8px' },
  qr: { background: '#fff', borderRadius: 14, padding: 12, width: 200, height: 200, margin: '0 auto' },
  small: { color: '#9A8BB8', fontSize: 12, lineHeight: 1.5, marginTop: 18 },
};
