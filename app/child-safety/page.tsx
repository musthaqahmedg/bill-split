import type { Metadata } from 'next';
import { BRAND } from '../../lib/brand';

export const metadata: Metadata = { title: `Child Safety Standards · ${BRAND.name}` };

const CONTACT = 'maginfosystems@gmail.com';
const UPDATED = '24 December 2026';

// 🛡️ Google Play asks every social app to publish this page (child safety standards policy).
export default function ChildSafety() {
  return (
    <main style={s.page}>
      <div style={s.wrap}>
        <p style={s.kicker}>🌙 {BRAND.upper}</p>
        <h1 style={s.title}>Child Safety Standards</h1>
        <p style={s.sub}>Last updated: {UPDATED} · Published by MAG Infosystems, the developer of {BRAND.name}</p>

        <h2 style={s.h2}>Our standard</h2>
        <p style={s.p}>
          {BRAND.name} has zero tolerance for child sexual abuse and exploitation (CSAE), including child sexual abuse
          material (CSAM), grooming, sextortion and trafficking. Any content or behaviour like this is banned in the app,
          in chats, in photos and in every shared link.
        </p>

        <h2 style={s.h2}>Who can use {BRAND.name}</h2>
        <ul style={s.ul}>
          <li>{BRAND.name} is for adults <b>18 and over only</b>. Everyone confirms they are 18+ before using the app.</li>
          <li>Accounts we find belong to someone under 18 are removed.</li>
          <li>Chats are private to the people a plan&apos;s host invites. There is no public feed and no way to message strangers.</li>
        </ul>

        <h2 style={s.h2}>How to report a concern</h2>
        <ul style={s.ul}>
          <li><b>In the app:</b> Me → About &amp; Help → <b>Chat with us</b>, or shake your phone on any screen to send a report to our team.</li>
          <li><b>By email:</b> <a style={s.link} href={`mailto:${CONTACT}?subject=Child%20safety%20report`}>{CONTACT}</a> (subject: Child safety report).</li>
          <li>If a child is in immediate danger, call <b>112</b> (India) or your local emergency number first.</li>
        </ul>

        <h2 style={s.h2}>What we do when we get a report</h2>
        <ul style={s.ul}>
          <li>We review every child safety report as our top priority.</li>
          <li>We remove the content and suspend or delete the accounts involved.</li>
          <li>We report child sexual abuse material and exploitation to the relevant authorities, including India&apos;s National
            Cyber Crime Reporting Portal (cybercrime.gov.in) and the National Center for Missing &amp; Exploited Children (NCMEC), as the law requires.</li>
          <li>We keep the evidence the law requires and share it only with the authorities.</li>
        </ul>

        <h2 style={s.h2}>Following the law</h2>
        <p style={s.p}>
          We comply with child safety laws in every country where {BRAND.name} is available, including India&apos;s POCSO Act and IT Act.
        </p>

        <h2 style={s.h2}>Child safety contact</h2>
        <p style={s.p}>
          Our designated contact for child safety is the {BRAND.name} team at MAG Infosystems:{' '}
          <a style={s.link} href={`mailto:${CONTACT}`}>{CONTACT}</a>. This person can speak to our CSAM prevention practices and how we follow them.
        </p>
      </div>
    </main>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#160A2B', color: '#fff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' },
  wrap: { maxWidth: 640, margin: '0 auto', padding: '32px 20px 60px', lineHeight: 1.6 },
  kicker: { color: '#C9A8FF', fontWeight: 700, fontSize: 12, letterSpacing: 1.5, margin: 0 },
  title: { fontSize: 30, fontWeight: 800, margin: '8px 0 4px' },
  sub: { color: '#8C7AAE', fontSize: 14, margin: '0 0 24px' },
  h2: { fontSize: 18, fontWeight: 700, margin: '24px 0 8px', color: '#C9A8FF' },
  p: { color: '#E6DAFF', margin: 0 },
  ul: { color: '#E6DAFF', margin: 0, paddingLeft: 20 },
  link: { color: '#C9A8FF', fontWeight: 700 },
};
