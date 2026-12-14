'use client';

import { useEffect, useState } from 'react';
import { BRAND } from '../lib/brand';

// 📲 Friends who scanned the table QR use the website only to see + pay their share.
// This card invites them into the app for everything else. `done` = they just paid → bigger "you're settled" moment.
export default function GetApp({ done = false }: { done?: boolean }) {
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setIos(/iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);
  if (hidden) return null;
  const canGet = BRAND.appLive && !ios;
  return (
    <section style={{ ...s.card, ...(done ? s.cardDone : null) }} data-testid="get-app">
      <button aria-label="Close" onClick={() => setHidden(true)} style={s.close}>×</button>
      <p style={s.title}>{done ? `🎉 You're settled! Your next night, sorted with ${BRAND.name}` : `🍻 Your own nights, sorted with ${BRAND.name}`}</p>
      <ul style={s.list}>
        <li>🧾 Snap a bill, everyone taps what they had</li>
        <li>🪩 Plan nights with your squad in one place</li>
        <li>💸 See where your money went each month</li>
      </ul>
      {canGet ? (
        <a href={BRAND.playUrl} style={s.btn} target="_blank" rel="noopener">Get it on Google Play</a>
      ) : (
        <p style={s.soon}>{ios ? '📱 iPhone app coming soon' : '📱 App coming soon to Google Play'}</p>
      )}
      <p style={s.small}>Free · {BRAND.line}</p>
    </section>
  );
}

const s: Record<string, React.CSSProperties> = {
  card: { position: 'relative', marginTop: 18, padding: '18px 18px 14px', borderRadius: 20, background: '#1A1426', border: '2px solid #3A2560', color: '#F4EEFF' },
  cardDone: { borderColor: '#E2FF3B', background: '#1C1A10' },
  close: { position: 'absolute', top: 6, right: 10, background: 'transparent', border: 0, color: '#9A8BB8', fontSize: 22, cursor: 'pointer', padding: 6 },
  title: { margin: '0 24px 8px 0', fontSize: 17, fontWeight: 800, lineHeight: 1.3 },
  list: { margin: '0 0 12px', paddingLeft: 0, listStyle: 'none', fontSize: 14, lineHeight: 1.8, color: '#D8CCF3' },
  btn: { display: 'block', textAlign: 'center', background: '#E2FF3B', color: '#111', borderRadius: 999, padding: '13px 14px', fontSize: 16, fontWeight: 800, textDecoration: 'none' },
  soon: { margin: 0, textAlign: 'center', padding: '11px 14px', borderRadius: 999, border: '1.5px dashed #6B5A8C', color: '#C4B5FD', fontSize: 14, fontWeight: 700 },
  small: { margin: '10px 0 0', textAlign: 'center', fontSize: 12, color: '#8A7BA6' },
};
