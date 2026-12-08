'use client';

import { useState } from 'react';
import { BRAND } from '../lib/brand';

// 🧾 The home page's live example: tap a friend, see what they had and what they pay.
// Real arithmetic: items split only among who had them, 5% tax shared in proportion.
const FRIENDS = ['Alina', 'Ravi', 'Sam', 'Kiran'] as const;
type Friend = (typeof FRIENDS)[number];
const ITEMS: { name: string; price: number; who: Friend[] }[] = [
  { name: 'Margherita pizza', price: 600, who: ['Alina', 'Ravi', 'Sam'] },
  { name: 'Peri peri fries', price: 320, who: ['Alina', 'Ravi', 'Sam', 'Kiran'] },
  { name: 'Virgin mojito', price: 300, who: ['Sam'] },
  { name: 'Beer × 2', price: 500, who: ['Ravi', 'Kiran'] },
  { name: 'Cold coffee', price: 180, who: ['Alina'] },
];
const SUBTOTAL = ITEMS.reduce((s, i) => s + i.price, 0);
const TAX = Math.round(SUBTOTAL * 0.05);
const TOTAL = SUBTOTAL + TAX;
const money = (n: number) => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 });
const shareOf = (f: Friend) => ITEMS.filter((i) => i.who.includes(f)).reduce((s, i) => s + i.price / i.who.length, 0) * (TOTAL / SUBTOTAL);

export default function Landing() {
  const [pick, setPick] = useState<Friend>('Kiran');
  const fair = shareOf(pick);
  const equal = TOTAL / FRIENDS.length;
  const diff = equal - fair;

  return (
    <main className="op">
      <style>{css}</style>

      <header className="op-hero">
        <div className="op-sign" role="img" aria-label={BRAND.name}>
          {BRAND.upper.split('').map((ch, i) => (
            <span key={i} style={{ animationDelay: `${0.25 + i * 0.22}s` }}>{ch}</span>
          ))}
        </div>
        <h1 className="op-title">Only pay for what you owe.</h1>
        <p className="op-lede">{BRAND.tagline} Scan the bill, everyone taps what they had, and each friend pays their own share on UPI.</p>
      </header>

      <section className="op-demo" aria-labelledby="op-demo-h">
        <h2 id="op-demo-h" className="op-h2">Who are you tonight?</h2>
        <div className="op-faces" role="radiogroup" aria-label="Pick a friend">
          {FRIENDS.map((f) => (
            <button key={f} role="radio" aria-checked={pick === f} className={'op-face' + (pick === f ? ' on' : '')} onClick={() => setPick(f)}>
              {f}
            </button>
          ))}
        </div>

        <div className="op-receipt">
          <p className="op-shop">Brik Oven, Koramangala</p>
          <p className="op-meta">Table 7 · 4 guests</p>
          <ul className="op-lines">
            {ITEMS.map((it) => {
              const mine = it.who.includes(pick);
              return (
                <li key={it.name} className={mine ? 'mine' : ''}>
                  <span className="op-item">
                    {it.name}
                    <small>{it.who.length === 4 ? 'everyone' : it.who.join(', ')}</small>
                  </span>
                  <span className="op-amt">{mine ? money(it.price / it.who.length) : money(it.price)}</span>
                </li>
              );
            })}
          </ul>
          <div className="op-sum">
            <span>Bill total incl. 5% tax</span>
            <span>{money(TOTAL)}</span>
          </div>
          <div className="op-you">
            <span>{pick} pays</span>
            <strong>{money(fair)}</strong>
          </div>
          <p className="op-vs" aria-live="polite">
            {diff > 0.5
              ? `Split equally, ${pick} would pay ${money(equal)}. That's ${money(diff)} for food ${pick} never had.`
              : `Split equally, ${pick} would pay ${money(equal)}. Fair means paying for what you actually had.`}
          </p>
        </div>
      </section>

      <section className="op-how" aria-labelledby="op-how-h">
        <h2 id="op-how-h" className="op-h2">How it works</h2>
        <ol>
          <li><b>Scan the bill.</b> Take a photo and every item is read for you, prices and tax included.</li>
          <li><b>Everyone taps what they had.</b> Shared a pizza with two friends? It splits three ways, only between you.</li>
          <li><b>Each friend gets their own bill on WhatsApp.</b> One link, their amount, a Pay with UPI button. Nobody sees anyone else's share.</li>
        </ol>
      </section>

      <section className="op-more" aria-labelledby="op-more-h">
        <h2 id="op-more-h" className="op-h2">Made for nights out</h2>
        <dl>
          <div><dt>Spaces</dt><dd>Plan the night with your group: who's in, what to bring, songs, and the bill in one place.</dd></div>
          <div><dt>Night Mode</dt><dd>See who's on the way, who's driving, and who got home safe.</dd></div>
          <div><dt>Two-second spends</dt><dd>Double-tap the back of your phone, or drop in a GPay screenshot, and the spend is logged.</dd></div>
        </dl>
      </section>

      <section className="op-soon">
        <p>{BRAND.name} is in testing with a small group right now. It's coming to the App Store and Google Play soon.</p>
      </section>

      <footer className="op-foot">
        <a href="/privacy">Privacy</a>
        <a href="/delete-account">Delete your account</a>
        <a href="/partner">For restaurants</a>
      </footer>
    </main>
  );
}

const css = `
.op{--night:#0E0E12;--ink:#F3F2F7;--mute:#9A98A6;--lime:#E2FF3B;--pink:#FF4FA0;--paper:#F6F3EA;--paperInk:#1D1B24;
  min-height:100vh;background:radial-gradient(120% 60% at 50% -10%,#2a1240 0%,var(--night) 55%);color:var(--ink);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:56px 20px 40px;}
.op>*{max-width:560px;margin-left:auto;margin-right:auto}
.op-hero{text-align:center;margin-bottom:56px}
.op-sign{display:inline-flex;gap:.06em;padding:.18em .5em;border:3px solid #7d8bff;border-radius:22px;
  box-shadow:0 0 12px #5865ff,0 0 38px rgba(88,101,255,.45),inset 0 0 18px rgba(88,101,255,.35);
  font:900 clamp(64px,18vw,112px)/1 ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif;letter-spacing:.04em}
.op-sign span{color:#ffd6f0;text-shadow:0 0 6px #ff4fa0,0 0 18px #ff4fa0,0 0 42px rgba(255,79,160,.7);opacity:.12;animation:op-on .5s steps(1) forwards}
@keyframes op-on{0%{opacity:.12}30%{opacity:1}45%{opacity:.25}60%,100%{opacity:1}}
.op-title{font-size:clamp(28px,7vw,40px);font-weight:850;letter-spacing:-.01em;margin:34px 0 12px;line-height:1.1;text-wrap:balance}
.op-lede{color:#c9c7d4;font-size:17px;line-height:1.55;margin:0 auto;max-width:30em}
.op-h2{font-size:22px;font-weight:800;margin:0 0 16px}
.op-demo{margin-bottom:64px}
.op-faces{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
.op-face{background:transparent;color:var(--ink);border:1.5px solid #3a3845;border-radius:999px;padding:9px 16px;font-size:15px;font-weight:700;cursor:pointer}
.op-face.on{background:var(--lime);border-color:var(--lime);color:#14140f}
.op-face:focus-visible{outline:3px solid var(--pink);outline-offset:2px}
.op-receipt{background:var(--paper);color:var(--paperInk);padding:22px 20px 26px;border-radius:4px 4px 0 0;position:relative;
  font-family:ui-monospace,"SF Mono",Menlo,Consolas,monospace;font-size:14px;transform:rotate(-.6deg);
  -webkit-mask:radial-gradient(9px at 50% 100%,#0000 98%,#000) 50% 100%/18px 100% repeat-x;mask:radial-gradient(9px at 50% 100%,#0000 98%,#000) 50% 100%/18px 100% repeat-x;padding-bottom:34px}
.op-shop{font-weight:800;font-size:16px;text-align:center;margin:0}
.op-meta{text-align:center;color:#6c6977;margin:4px 0 14px;font-size:12px}
.op-lines{list-style:none;margin:0;padding:12px 0;border-top:1px dashed #b9b4a6;border-bottom:1px dashed #b9b4a6}
.op-lines li{display:flex;justify-content:space-between;gap:12px;padding:7px 8px;margin:0 -8px;border-radius:6px;color:#8d8a96;transition:background .2s,color .2s}
.op-lines li.mine{color:var(--paperInk);background:#e6f8a0}
.op-item small{display:block;font-size:11px;color:inherit;opacity:.75;margin-top:2px}
.op-amt{white-space:nowrap;font-weight:700}
.op-sum,.op-you{display:flex;justify-content:space-between;margin-top:12px}
.op-sum{color:#6c6977}
.op-you{font-size:18px;align-items:baseline}
.op-you strong{font-size:26px}
.op-vs{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.5;color:#4a4754;margin:10px 0 0}
.op-how{margin-bottom:56px}
.op-how ol{margin:0;padding-left:22px;display:grid;gap:14px}
.op-how li{line-height:1.55;color:#c9c7d4;padding-left:4px}
.op-how li::marker{color:var(--lime);font-weight:800}
.op-how b,.op-more dt{color:var(--ink)}
.op-more{margin-bottom:56px}
.op-more dl{margin:0;display:grid;gap:18px}
.op-more dt{font-weight:800;margin-bottom:4px}
.op-more dd{margin:0;color:#c9c7d4;line-height:1.55}
.op-soon{border-left:3px solid var(--pink);padding:4px 0 4px 16px;color:#c9c7d4;line-height:1.55;margin-bottom:48px}
.op-soon p{margin:0}
.op-foot{display:flex;gap:20px;flex-wrap:wrap;font-size:14px;border-top:1px solid #26242e;padding-top:20px}
.op-foot a{color:var(--mute)}
.op-foot a:focus-visible{outline:2px solid var(--lime);outline-offset:3px}
@media (prefers-reduced-motion:reduce){.op-sign span{animation:none;opacity:1}.op-lines li{transition:none}}
`;
