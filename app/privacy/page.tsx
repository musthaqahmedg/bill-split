import type { Metadata } from 'next';
import { BRAND } from '../../lib/brand';

export const metadata: Metadata = { title: `Privacy Policy · ${BRAND.name}` };

const CONTACT = 'maginfosystems@gmail.com';
const UPDATED = '12 November 2026';

export default function Privacy() {
  return (
    <main style={s.page}>
      <div style={s.wrap}>
        <p style={s.kicker}>🌙 {BRAND.upper}</p>
        <h1 style={s.title}>Privacy Policy</h1>
        <p style={s.sub}>Last updated: {UPDATED}</p>

        <h2 style={s.h2}>What we collect</h2>
        <ul style={s.ul}>
          <li><b>Your email or phone number</b>, to log you in.</li>
          <li><b>Your name and UPI ID</b>, if you add them, so friends know who to pay.</li>
          <li><b>Your bills</b>: restaurant, items, prices, and the names of friends you add.</li>
          <li><b>Plans and parties</b> you create: place, date, budget, friends, the bring list, chat, polls, bookings and safe-night check-ins.</li>
          <li><b>App usage</b>: which screens you open and actions like creating a plan, so we can fix problems and improve the app.</li>
          <li><b>Notifications</b>: a push token for your phone, so we can send alerts like friend requests and chat messages. You can hide message previews in Profile, or turn notifications off in your phone’s settings.</li>
          <li><b>Bug notes</b>: when you shake your phone to report a problem, we save your note, any screenshot you add, the page you were on and your phone model. Only our team can see it.</li>
          <li><b>Crash reports</b>: if the app breaks, an error report is sent to Sentry (stored in the EU) with the error, the page you were on, your phone model and an account ID. No names, numbers, emails or bill contents.</li>
          <li><b>Plan chats</b>: only people in the plan can read them. A chat disappears from the app 30 days after its last message, is kept locked away for 1 year as Indian data-protection rules require, and is then permanently deleted.</li>
          <li><b>Help chat</b>: messages you send in “Chat with us”, so our team can reply. Only you and our team can see them.</li>
          <li><b>Your contacts</b>: never uploaded or stored. When you pick friends from contacts, only the people you choose are added. To find friends already on the app, your phone sends scrambled codes (SHA-256), never the numbers, and nothing is saved.</li>
          <li><b>Guest mode</b>: you can try the app without signing up. Your guest data is kept until you save your account or log out. A guest account that was never used (no bills, plans, spends or anything else) is deleted automatically after 30 days.</li>
          <li><b>Your location</b>, only when you allow it: to show places near you, and to share your live location with a plan&apos;s crew when you turn it on (15 minutes to 8 hours). Only that plan&apos;s crew can see it, and it is deleted as soon as sharing ends. We never track you in the background.</li>
          <li><b>Your spends and budget</b>: amounts you log in My money (like a cab or snacks) and the monthly budget you set. Only you can see them.</li>
          <li><b>Pockets</b>: if you use Pockets, the income you type, your pockets and their amounts, goals, money moved between pockets, which pocket each spend or bill share came from, and your round-up and badge settings. Only you can see them. You can change or delete them anytime, and they are included in Download my data.</li>
          <li><b>Group pockets</b>: in a plan, the target the host sets and who has paid in how much. Everyone in that plan (and anyone with its invite link) can see this, so only add what you're happy to share with the squad.</li>
          <li><b>Big events</b>: if you allow location, we work out your nearest city and save only the <b>city name</b> (never your exact location) so we can alert you about big events there. When you tap “I’m going” on an event, your accepted friends can see your name; everyone else sees only a count. Turn event alerts off any time in Profile.</li>
          <li><b>Group expenses</b> (Manual Split): the groups you make, the names you add, each expense (title, amount, date, who paid, how it was split) and settle-ups you record. Only you can see them in the app.</li>
          <li><b>Plan photos</b>: photos you add to a plan’s chat or Memories. People in that plan can see them. They are deleted with the plan or your account.</li>
          <li><b>Plan extras</b>: a theme or dress code, a cleanup crew, and song requests with votes. People in that plan (and anyone with its invite link) can see them.</li>
          <li><b>Invites</b>: your invite code and, if you used one, who invited you. When someone uses your code you become friends automatically. Your invite link shows your <b>first name only</b> to anyone who opens it.</li>
          <li><b>Feedback</b>: your answers to the short feedback questions after a bill, so we can improve the app.</li>
          <li><b>Bill photos</b> you scan. They are sent to Google Gemini to read the items, and we do not keep the photo.</li>
        </ul>

        <h2 style={s.h2}>How we use it</h2>
        <ul style={s.ul}>
          <li>Only to run the app: split bills, plan with friends, show who owes what, and help friends pay you.</li>
          <li>We <b>never sell</b> your data, and we show no ads based on it.</li>
          <li>We <b>never hold your money</b>: payments go straight between friends (UPI).</li>
          <li>You can <b>download all your data</b> any time: Profile → Your data & privacy.</li>
        </ul>

        <h2 style={s.h2}>Shared links</h2>
        <p style={s.p}>
          When you share a bill link, anyone with that link can see that bill, the names on it, and your UPI ID.
          Only share it with the people at the table.
        </p>
        <p style={s.p}>
          A plan’s invite link lets anyone with it see the plan’s title, date, place, guest names, chat, list, photos and songs.
          Your personal invite link shows only your first name and your code.
        </p>

        <h2 style={s.h2}>Where it is stored</h2>
        <p style={s.p}>
          Your data is stored securely with Supabase. Each person can only see their own bills inside the app.
        </p>

        <h2 style={s.h2}>Deleting your data</h2>
        <p style={s.p}>
          In the app, go to <b>Profile → Delete my account</b>, or on the web at <a href="/delete-account" style={{ textDecoration: 'underline' }}>{BRAND.host}/delete-account</a>. This permanently deletes your account and all your data: bills and plans you created, photos, friends, messages and notifications.
        </p>

        <h2 style={s.h2}>Your rights</h2>
        <p style={s.p}>
          Under India&apos;s Digital Personal Data Protection Act, 2023, you can: see and download your data (Profile → Your data &amp; privacy), correct it, withdraw your consent and have it erased (Profile → Delete my account), and raise a complaint. We ask for your consent before using your data, and you can withdraw it at any time.
        </p>

        <h2 style={s.h2}>How long we keep it</h2>
        <p style={s.p}>
          Your data stays while your account is active. When you delete your account, it is removed from the app straight away. Where Indian law requires us to keep certain records and logs (for example, for one year), we keep them locked away and use them for nothing else, then delete them.
        </p>

        <h2 style={s.h2}>If something goes wrong</h2>
        <p style={s.p}>If there is ever a data breach that affects you, we will tell you and the Data Protection Board of India without delay, with what happened and what we are doing about it.</p>

        <h2 style={s.h2}>Children</h2>
        <p style={s.p}>The app is only for people aged 18 or over. Everyone confirms this before using it. If we learn that someone under 18 has an account, we delete it.</p>

        <h2 style={s.h2}>Grievance officer</h2>
        <p style={s.p}>
          For any complaint about your data, write to our Grievance Officer at MAG Infosystems: <a href={`mailto:${CONTACT}`} style={s.link}>{CONTACT}</a>. We reply within 7 days and resolve within 30 days. If you are not satisfied, you can complain to the Data Protection Board of India.
        </p>

        <h2 style={s.h2}>Contact us</h2>
        <p style={s.p}>{BRAND.name} is made by <b>MAG Infosystems</b>. Questions about your data? Write to us: <a href={`mailto:${CONTACT}`} style={s.link}>{CONTACT}</a></p>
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