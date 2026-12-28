import type { Metadata } from 'next';
import { BRAND } from '../../lib/brand';

export const metadata: Metadata = {
  title: `Join the ${BRAND.name} beta · Android`,
  description: 'Test W8UP early on Android: split the bill by what each person had, plan nights out with your squad. 2 minutes to join.',
};

const GROUP = 'https://groups.google.com/g/w8up-beta';
const OPT_IN = 'https://play.google.com/apps/testing/com.maginfosystems.w8up';
const STORE = 'https://play.google.com/store/apps/details?id=com.maginfosystems.w8up';
const CONTACT = 'maginfosystems@gmail.com';

// 🧪 One link for every beta post: the 3 steps strangers need to become testers
export default function Beta() {
  return (
    <main style={s.page}>
      <div style={s.wrap}>
        <p style={s.kicker}>🌙 {BRAND.upper} · ANDROID BETA</p>
        <h1 style={s.title}>Don&apos;t split equally.<br /><span style={{ color: '#E2FF3B' }}>Split fairly.</span></h1>
        <p style={s.lead}>
          Snap the bill, everyone taps what they had, tax is shared fairly, and each friend pays you by UPI.
          Plus squad plans, chat and get-home-safe check-ins.
        </p>

        <h2 style={s.h2}>Join in 2 minutes</h2>
        <div style={s.warn}>
          ⚠️ <b>Please do all 3 steps.</b> Joining the group alone doesn&apos;t count. Google only counts you after step 2, when you tap <b>&quot;Become a tester&quot;</b>.
        </div>
        <ol style={s.ol}>
          <li style={s.li}>
            <b>Join the tester group</b> with the Google account on your Android phone. It opens in a new tab, so <b>come back here</b> after joining.
            <br /><a style={s.btn} href={GROUP} target="_blank" rel="noopener noreferrer">1 · Join the group ↗</a>
          </li>
          <li style={{ ...s.li, ...s.key }}>
            <span style={s.badge}>MOST IMPORTANT</span><br />
            <b>Tap &quot;Become a tester&quot;</b> on the Google Play page (same Google account). You should then see <b>&quot;You are a tester&quot;</b>.
            <br /><a style={s.btn} href={OPT_IN} target="_blank" rel="noopener noreferrer">2 · Become a tester ↗</a>
            <br /><span style={s.small}>If it says the page isn&apos;t available, wait a minute after joining the group and try again.</span>
          </li>
          <li style={s.li}>
            <b>Install {BRAND.name}</b> from the Play Store and <b>keep it for 14 days</b>. Open it now and then. That&apos;s it!
            <br /><a style={s.btn} href={STORE}>3 · Install from Play</a>
          </li>
        </ol>

        <h2 style={s.h2}>Good to know</h2>
        <ul style={s.ul}>
          <li>Android only for now · open in every country · adults 18+.</li>
          <li>Free. No ads. Try it as a guest, no sign-up needed.</li>
          <li>Why 14 days? Google asks new apps to be tested by 12 people for 14 days before they can launch for everyone. You&apos;re helping a small indie team launch 🙏</li>
          <li>Found a bug? Shake your phone in the app, or write to <a style={s.link} href={`mailto:${CONTACT}?subject=W8UP%20beta%20feedback`}>{CONTACT}</a>.</li>
        </ul>

        <p style={s.foot}>
          Made in Kerala by MAG Infosystems · <a style={s.link} href="/privacy">Privacy</a> · <a style={s.link} href="/child-safety">Child safety</a>
        </p>
      </div>
    </main>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#160A2B', color: '#fff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  wrap: { maxWidth: 560, margin: '0 auto', padding: '36px 20px 60px', lineHeight: 1.6 },
  kicker: { color: '#C9A8FF', fontWeight: 700, fontSize: 12, letterSpacing: 1.5, margin: 0 },
  title: { fontSize: 34, fontWeight: 800, margin: '10px 0 12px', lineHeight: 1.15 },
  lead: { color: '#E6DAFF', fontSize: 16, margin: '0 0 8px' },
  h2: { fontSize: 18, fontWeight: 700, margin: '28px 0 10px', color: '#C9A8FF' },
  ol: { color: '#E6DAFF', margin: 0, paddingLeft: 20 },
  li: { marginBottom: 18 },
  btn: { display: 'inline-block', marginTop: 8, background: '#E2FF3B', color: '#0E0321', fontWeight: 800, borderRadius: 26, padding: '12px 22px', textDecoration: 'none' },
  ul: { color: '#E6DAFF', margin: 0, paddingLeft: 20 },
  link: { color: '#C9A8FF', fontWeight: 700 },
  warn: { background: 'rgba(255,79,154,0.14)', border: '1px solid rgba(255,79,154,0.5)', borderRadius: 14, padding: '12px 14px', color: '#FFE3F0', fontSize: 15, margin: '0 0 16px' },
  key: { background: 'rgba(226,255,59,0.08)', border: '1px solid rgba(226,255,59,0.45)', borderRadius: 14, padding: '12px 14px', marginLeft: -20, paddingLeft: 34 },
  badge: { display: 'inline-block', background: '#E2FF3B', color: '#0E0321', fontSize: 11, fontWeight: 800, letterSpacing: 1, borderRadius: 8, padding: '2px 8px' },
  small: { fontSize: 13, color: '#B8A6D9' },
  foot: { color: '#8C7AAE', fontSize: 13, marginTop: 32 },
};
