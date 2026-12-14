'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../../../lib/supabaseBrowser';
import GetApp from '../../../components/GetApp';

type Claim = { participant_id: string; paid_by: string | null; units?: number };
type Item = { id: string; name: string; price: number; quantity: number; kind: string | null; about: string | null; claims: Claim[] };
type Person = { id: string; name: string; amount_due: number; paid_amount?: number; tip_amount?: number; joined?: boolean; not_drinking: boolean; paid: boolean; says_paid?: boolean; tagged?: boolean };

export type SharedBill = {
  restaurant: string | null;
  authenticity?: { verdict: string; signs?: string[] } | null;
  bill_date: string | null;
  total: number;
  tip?: number; // 💁 tip the leader paid with the bill: split equally, already inside everyone's amount
  payee_name: string | null;
  payee_upi: string | null;
  paid_mode?: 'me' | 'friend' | 'unpaid' | 'multi';
  people: Person[];
  items: Item[];
};

// 💳 Who paid the bill → fewest payments so everyone pays exactly their share
function transfers(bill: SharedBill) {
  if (bill.paid_mode === 'unpaid') return [] as { from: string; to: string; amount: number }[];
  const paid: Record<string, number> = {};
  bill.people.forEach((p) => {
    const v = Number(p.paid_amount) || 0;
    if (v > 0) paid[p.id] = v;
  });
  if (!Object.keys(paid).length) {
    const me = bill.people.find((p) => p.name === 'Me'); // old bills: the person who shared it paid
    if (me) paid[me.id] = Math.round(Number(bill.total) || 0);
  }
  const bal = bill.people.map((p) => ({ id: p.id, v: Math.round((paid[p.id] || 0) - (Number(p.amount_due) || 0)) }));
  const cred = bal.filter((b) => b.v > 0).sort((a, b) => b.v - a.v);
  const debt = bal.filter((b) => b.v < 0).map((b) => ({ id: b.id, v: -b.v })).sort((a, b) => b.v - a.v);
  const out: { from: string; to: string; amount: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < debt.length && j < cred.length) {
    const amt = Math.min(debt[i].v, cred[j].v);
    if (amt > 0) out.push({ from: debt[i].id, to: cred[j].id, amount: amt });
    debt[i].v -= amt;
    cred[j].v -= amt;
    if (debt[i].v === 0) i++;
    if (cred[j].v === 0) j++;
  }
  return out;
}

const EMOJI: Record<string, string> = { alcohol: '🍺', soft: '🥤', food: '🍽️' };
const inr = (n: number) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const money = (n: number) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');

// Opens GPay / PhonePe / Paytm with the amount filled in
const upiLink = (upi: string, name: string, amount: number, note: string) =>
  `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(name)}&am=${(Math.round(amount * 100) / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;

const FACES = ['#E2FF3B', '#FF4FA0', '#55E0F0', '#FF8A3D', '#A98BFF', '#7CFFB2'];
const ini = (n: string) => n.trim().slice(0, 2).toUpperCase();

export default function ShareView({ bill, token, start }: { bill: SharedBill; token: string; start?: string }) {
  // 📤 opened from their own WhatsApp bill (?p=friend): only their share shows, from the very first paint
  const startOk = !!start && bill.people.some((p) => p.id === start && p.name !== 'Me');
  const startHasItems = startOk && bill.items.some((it) => it.claims.some((c) => c.participant_id === start));
  const [me, setMe] = useState<string | null>(startOk ? start! : null);
  const [solo, setSolo] = useState(startOk);
  const [qr, setQr] = useState('');
  const [claimed, setClaimed] = useState(false); // 💸 said "I've paid" (the host still confirms)
  const claimPaid = async () => {
    if (!me) return;
    const { error } = await supabase().rpc('bill_claim_paid', { p_token: token, p_participant: me });
    if (!error) setClaimed(true);
  };
  const [copied, setCopied] = useState(false);
  // 🙋 New friend at the table: add their own name
  const [newName, setNewName] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinErr, setJoinErr] = useState('');
  const join = async () => {
    setJoining(true);
    setJoinErr('');
    const { data, error } = await supabase().rpc('bill_join', { p_token: token, p_name: newName });
    setJoining(false);
    if (error) return setJoinErr(error.message);
    window.location.href = `${window.location.pathname}?p=${data}`;
  };
  // 🙈 Everyone's share only after the leader says yes
  const [view, setView] = useState<'none' | 'new' | 'ok' | 'no'>('none');
  const askFull = async () => {
    const { data, error } = await supabase().rpc('bill_request_full', { p_token: token, p_participant: me });
    if (!error) setView((data as 'new' | 'ok') || 'new');
  };
  const checkView = async (who: string | null) => {
    if (!who) return;
    const { data } = await supabase().rpc('bill_view_status', { p_token: token, p_participant: who });
    if (data) setView(data as 'none' | 'new' | 'ok' | 'no');
  };
  useEffect(() => { checkView(me); }, [me]); // eslint-disable-line react-hooks/exhaustive-deps
  // 💁 Personal tip (only when the leader didn't tip with the bill)
  const billTip = Number(bill.tip) || 0;
  const [myTip, setMyTip] = useState(0);
  const [tipAsk, setTipAsk] = useState(false);
  const [tipOther, setTipOther] = useState('');
  const saveTip = async (amt: number) => {
    setTipAsk(false);
    const { data, error } = await supabase().rpc('bill_add_tip', { p_token: token, p_participant: me, p_amount: amt });
    if (!error) setMyTip(Number(data) || 0);
  };
  // 🙋 Tag what I had
  const [tagging, setTagging] = useState(startOk && !startHasItems && bill.items.length > 0);
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState('');
  const startTagging = () => {
    const pre: Record<string, number> = {};
    bill.items.forEach((it) => {
      const c = it.claims.find((x) => x.participant_id === me);
      if (c) pre[it.id] = c.units || 1;
    });
    setPicks(pre);
    setSent('');
    setTagging(true);
  };
  const togglePick = (id: string) => setPicks((p) => {
    const n = { ...p };
    if (n[id]) delete n[id];
    else n[id] = 1;
    return n;
  });
  const setCount = (id: string, v: number, max: number) => setPicks((p) => ({ ...p, [id]: Math.max(1, Math.min(Math.max(max, 1), v)) }));
  const sendPicks = async () => {
    setSending(true);
    const items = Object.entries(picks).map(([item_id, units]) => ({ item_id, units }));
    const { error } = await supabase().rpc('submit_self_claims', { p_token: token, p_participant: me, p_items: items });
    setSending(false);
    if (error) return setSent('❌ ' + error.message);
    setTagging(false);
    setSent(`✅ Sent to ${payee}! They'll update the split.`);
  };
  const nameOf = Object.fromEntries(bill.people.map((p) => [p.id, p.name]));
  const colorOf = (id: string) => FACES[Math.max(0, bill.people.findIndex((p) => p.id === id)) % FACES.length];
  const pick = (id: string) => {
    setMe(id);
    setSent('');
    const hasItems = bill.items.some((it) => it.claims.some((c) => c.participant_id === id));
    if (!hasItems && bill.items.length) {
      // split by items and nothing is yours yet → straight to "What did you have?"
      const pre: Record<string, number> = {};
      setPicks(pre);
      setTagging(true);
    } else setTagging(false);
  };
  const payee = bill.payee_name || 'your friend';

  const lines = (pid: string) =>
    bill.items
      .filter((it) => it.claims.some((c) => c.participant_id === pid))
      .map((it) => {
        const c = it.claims.find((x) => x.participant_id === pid)!;
        const total = it.claims.reduce((s, x) => s + (x.units || 1), 0) || 1;
        const units = c.units || 1;
        return {
          name: it.name,
          kind: it.kind,
          qty: it.quantity,
          share: (Number(it.price) * units) / total,
          ways: it.claims.length,
          had: total !== it.claims.length ? `had ${units} of ${total}` : null,
          coveredBy: c.paid_by && c.paid_by !== pid ? nameOf[c.paid_by] : null,
        };
      });

  const covering = (pid: string) => {
    const who = new Set<string>();
    bill.items.forEach((it) =>
      it.claims.forEach((c) => {
        if (c.paid_by === pid && c.participant_id !== pid) who.add(nameOf[c.participant_id]);
      })
    );
    return [...who];
  };

  const mine = bill.people.find((p) => p.id === me) || null;
  useEffect(() => { setMyTip(Number(mine && mine.tip_amount) || 0); }, [me]); // eslint-disable-line react-hooks/exhaustive-deps
  const moves = transfers(bill);
  const myMoves = mine ? moves.filter((m) => m.from === mine.id) : [];
  // 📷 QR of the same UPI payment (scan it from another phone)
  const toPayee = myMoves.find((m) => nameOf[m.to] === 'Me');
  const payAmt = (m: { to: string; amount: number }) => m.amount + (nameOf[m.to] === 'Me' ? myTip : 0); // 💁 their tip goes to the leader with their share
  const qrLink = toPayee && bill.payee_upi ? upiLink(bill.payee_upi, payee, payAmt(toPayee), `${bill.restaurant || 'Bill'} split`) : '';
  useEffect(() => {
    if (!qrLink) return setQr('');
    QRCode.toDataURL(qrLink, { margin: 1, width: 220 }).then(setQr).catch(() => setQr(''));
  }, [qrLink]);
  const canTip = !!(mine && toPayee && !billTip && !mine.paid && !mine.says_paid && !claimed && bill.paid_mode !== 'unpaid');
  useEffect(() => {
    if (!canTip || Number(mine && mine.tip_amount) > 0) return;
    try { if (sessionStorage.getItem('tipAsked:' + me)) return; } catch {}
    const t = setTimeout(() => setTipAsk(true), 900);
    return () => clearTimeout(t);
  }, [canTip, me]); // eslint-disable-line react-hooks/exhaustive-deps
  const closeTip = (amt: number | null) => {
    try { sessionStorage.setItem('tipAsked:' + me, '1'); } catch {}
    if (amt === null) return setTipAsk(false);
    saveTip(amt);
  };
  // 👑 Whoever paid the whole bill leads it
  const friendPayer = bill.people.find((p) => Number(p.paid_amount) > 0 && p.name !== 'Me');
  const leader = bill.paid_mode === 'friend' && friendPayer ? friendPayer.name : payee;
  const getsBack = mine ? moves.filter((m) => m.to === mine.id).reduce((a, m) => a + m.amount, 0) : 0;
  const nameFor = (id: string) => (nameOf[id] === 'Me' ? payee : nameOf[id]);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(bill.payee_upi || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <main style={s.page}>
      <div style={s.wrap}>
        <p style={s.kicker}>🌙 THE NIGHT, SORTED</p>
        <h1 style={s.title}>{bill.restaurant || 'Night out'}</h1>
        {bill.paid_mode !== 'unpaid' ? <p style={s.leader} data-testid="leader">👑 {leader} paid the bill · leader</p> : null}
        {bill.authenticity ? (
          bill.authenticity.verdict === 'looks_real' ? (
            <p style={{ color: '#34D399', fontSize: 13, fontWeight: 700, margin: '4px 0 0' }}>✅ Checked: looks like a genuine bill</p>
          ) : (
            <div style={{ background: 'rgba(251,191,36,0.12)', border: '1px solid #FBBF24', borderRadius: 12, padding: '10px 12px', margin: '10px 0 0' }}>
              <div style={{ color: '#FBBF24', fontWeight: 800, fontSize: 14 }}>
                {bill.authenticity.verdict === 'likely_fake' ? '🚩 This bill may be edited or AI-made' : '⚠️ Some parts of this bill look unusual'}
              </div>
              {(bill.authenticity.signs || []).map((x) => (
                <div key={x} style={{ color: '#E9DDFF', fontSize: 13, marginTop: 4 }}>• {x}</div>
              ))}
            </div>
          )
        ) : null}
        <p style={s.sub}>
          {bill.bill_date ? `${bill.bill_date} · ` : ''}Total {money(bill.total)} · {bill.people.length} people
        </p>

        <section style={s.box}>
          {solo && mine ? (
            <p style={s.boxTitle}>Hi {mine.name}! 👋 <button onClick={() => setSolo(false)} style={{ background: 'none', border: 'none', color: '#9A98A6', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', padding: 0, marginLeft: 6 }}>Not you?</button></p>
          ) : (
          <>
          <p style={s.boxTitle}>Tap your face 👇</p>
          <div style={s.faces}>
            {bill.people.filter((p) => p.name !== 'Me').map((p) => (
              <button key={p.id} onClick={() => pick(p.id)} style={s.faceBtn}>
                <span style={{ ...s.faceRing, borderColor: me === p.id ? colorOf(p.id) : 'transparent' }}>
                  <span style={{ ...s.faceDot, background: colorOf(p.id) }}>{ini(p.name)}</span>
                </span>
                <span style={{ ...s.faceName, color: me === p.id ? '#F7F7F9' : '#9A98A6' }}>{p.name}</span>
              </button>
            ))}
          </div>
          {!me ? (
            <div style={s.joinBox}>
              <p style={s.joinTitle}>🙋 Not on the list? Add your name</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Your name" maxLength={30} style={s.joinInput} aria-label="Your name" />
                <button onClick={join} disabled={joining || !newName.trim()} style={s.joinBtn}>{joining ? '…' : 'Join'}</button>
              </div>
              {joinErr ? <p style={{ ...s.youNote, color: '#F87171' }}>{joinErr}</p> : null}
              <p style={s.youNote}>{leader} sees that you joined, then you tick what you had.</p>
            </div>
          ) : null}
          </>
          )}

          {mine && !(tagging && lines(mine.id).length === 0) && (
            <div style={s.you}>
              {bill.paid_mode === 'unpaid' ? (
                <>
                  <p style={s.youLabel}>⏳ Not paid yet. Your share</p>
                  <p style={s.youBig}>{inr(mine.amount_due)}</p>
                  <p style={s.youNote}>Includes your share of tax & service{billTip ? ` + ${inr(billTip / Math.max(1, bill.people.length))} tip (the ₹${Math.round(billTip)} tip is split equally)` : ''}.</p>
                </>
              ) : mine.paid ? (
                <p style={s.youBig}>Paid ✅</p>
              ) : mine.says_paid || claimed ? (
                <>
                  <p style={s.youBig}>💸 Sent</p>
                  <p style={s.youNote}>We told {payee} you paid. It shows as paid once they confirm they received it.</p>
                </>
              ) : getsBack > 0 ? (
                <>
                  <p style={s.youLabel}>💳 You paid the bill. You get back</p>
                  <p style={s.youBig}>{inr(getsBack)}</p>
                </>
              ) : myMoves.length === 0 ? (
                <p style={s.youBig}>{Number(mine.amount_due) === 0 && lines(mine.id).length > 0 ? "You're covered 💛" : 'All settled ✅'}</p>
              ) : (
                <>
                  {myMoves.map((m) => (
                    <div key={m.to}>
                      <p style={s.youLabel}>You owe {nameFor(m.to)}</p>
                      <p style={s.youBig}>{inr(payAmt(m))}</p>
                      {nameOf[m.to] === 'Me' && myTip > 0 ? <p style={s.youNote}>💁 Includes your {inr(myTip)} tip <button onClick={() => setTipAsk(true)} style={s.linkBtn}>change</button></p> : null}
                      {nameOf[m.to] === 'Me' && canTip && myTip === 0 ? <button onClick={() => setTipAsk(true)} style={s.linkBtn}>💁 Add a tip for the staff</button> : null}
                    </div>
                  ))}
                  <p style={s.youNote}>Includes your share of tax & service{billTip ? ` + ${inr(billTip / Math.max(1, bill.people.length))} tip (the ₹${Math.round(billTip)} tip is split equally)` : ''}.</p>
                </>
              )}

              {!mine.paid && !mine.says_paid && !claimed && bill.paid_mode !== 'unpaid' && myMoves.length ? (
                <button onClick={claimPaid} style={s.claimPaidBtn}>✅ I've paid</button>
              ) : null}
              {!mine.paid && !mine.says_paid && !claimed && bill.paid_mode !== 'unpaid' && myMoves.map((m) =>
                nameOf[m.to] === 'Me' && bill.payee_upi ? (
                  <div key={'pay' + m.to}>
                    <a href={upiLink(bill.payee_upi, payee, payAmt(m), `${bill.restaurant || 'Bill'} split`)} style={s.payBtn}>
                      Pay {payee} {inr(payAmt(m))} with UPI
                    </a>
                    <button onClick={copyUpi} style={s.copyBtn}>
                      {copied ? 'Copied ✅' : `Copy UPI ID: ${bill.payee_upi}`}
                    </button>
                    <p style={s.youNote}>If the Pay button doesn't open your UPI app, copy the ID and pay in GPay / PhonePe / Paytm.</p>
                    {qr ? (
                      <div style={{ textAlign: 'center', marginTop: 12 }}>
                        <img src={qr} alt={`UPI QR to pay ${inr(payAmt(m))}`} data-testid="pay-qr" style={{ width: 180, height: 180, borderRadius: 12, background: '#fff', padding: 8 }} />
                        <p style={s.youNote}>Or scan this from another phone</p>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p key={'pay' + m.to} style={s.youNote}>💸 Pay {nameFor(m.to)} {inr(m.amount)} by UPI (ask them for their UPI ID).</p>
                )
              )}

              {!tagging ? (
                <button onClick={startTagging} style={s.tagBtn}>🙋 Not right? Tick what you had</button>
              ) : null}
              {sent ? <p style={{ ...s.youNote, color: sent.startsWith('✅') ? '#34D399' : '#F87171', fontSize: 14 }}>{sent}</p> : null}
            </div>
          )}

          {mine && tagging ? (
            <div style={s.tagBox}>
              <p style={s.what}>What did <span style={{ color: colorOf(me!) === FACES[0] ? '#FF4FA0' : colorOf(me!) }}>{mine ? mine.name : 'you'}</span> have?</p>
              <p style={{ ...s.youNote, margin: '0 0 12px' }}>Tick your items. Shared something? Tick it too, and it gets split. {payee} checks it before anything changes.</p>
              {bill.items.map((it) => {
                const on = !!picks[it.id];
                const others = it.claims.filter((c) => c.participant_id !== me).map((c) => c.participant_id);
                return (
                  <div key={it.id} style={{ ...s.tagRow, ...(on ? s.tagRowOn : {}) }}>
                    <button onClick={() => togglePick(it.id)} style={s.tagName}>
                      <span style={{ ...s.box2, ...(on ? s.box2On : {}) }}>{on ? '✓' : ''}</span>
                      <span style={{ flex: 1 }}>
                        <span style={{ display: 'block', fontWeight: 800, fontSize: 16 }}>{it.quantity > 1 ? `${it.quantity} × ` : ''}{it.name} {it.kind ? EMOJI[it.kind] : ''}</span>
                        {others.length ? (
                          <span style={s.also}>
                            {others.slice(0, 4).map((o, j) => (
                              <span key={o} style={{ ...s.alsoDot, background: colorOf(o), marginLeft: j ? -6 : 0 }}>{ini(nameOf[o] === 'Me' ? payee : nameOf[o])}</span>
                            ))}
                            <span style={{ marginLeft: 6 }}>also had this</span>
                          </span>
                        ) : null}
                      </span>
                      <span style={s.tagPrice}>{money(Number(it.price))}</span>
                    </button>
                    {on && it.quantity > 1 ? (
                      <div style={s.counter}>
                        <span style={{ color: '#9A98A6', fontSize: 13 }}>How many did you have?</span>
                        <button style={s.step} onClick={() => setCount(it.id, picks[it.id] - 1, it.quantity)}>−</button>
                        <b style={{ minWidth: 22, textAlign: 'center' }}>{picks[it.id]}</b>
                        <button style={s.step} onClick={() => setCount(it.id, picks[it.id] + 1, it.quantity)}>＋</button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
              <button onClick={sendPicks} disabled={sending || !Object.keys(picks).length} style={{ ...s.payBtn, width: '100%', border: 'none', cursor: 'pointer', opacity: Object.keys(picks).length ? 1 : 0.45 }}>
                {sending ? 'Sending…' : Object.keys(picks).length ? `Done · send ${Object.keys(picks).length} item${Object.keys(picks).length === 1 ? '' : 's'} to ${payee} →` : 'Tick what you had'}
              </button>
              {mine && lines(mine.id).length ? <button onClick={() => setTagging(false)} style={s.copyBtn}>Cancel</button> : null}
            </div>
          ) : null}
        </section>

        {me && view !== 'ok' ? (
          <div style={s.fullBox} data-testid="full-bill">
            {view === 'new' ? (
              <p style={s.youNote}>⏳ Asked {leader}. Everyone's share shows here once they say yes. <button onClick={() => checkView(me)} style={s.linkBtn}>Check again</button></p>
            ) : view === 'no' ? (
              <p style={s.youNote}>🙈 {leader} kept the full bill private this time. Ask them in the chat if you have questions.</p>
            ) : (
              <button onClick={askFull} style={s.copyBtn}>👀 Request the full bill from {leader}</button>
            )}
          </div>
        ) : null}
        {view === 'ok' ? <h2 style={s.h2}>Everyone&apos;s share</h2> : null}
        {bill.people.filter((p) => view === 'ok').map((p) => {
          const ls = lines(p.id);
          const cov = covering(p.id);
          const isMe = me === p.id;
          return (
            <div key={p.id} style={{ ...s.card, ...(isMe ? s.cardMe : {}) }}>
              <div style={s.cardTop}>
                <span style={s.name}>
                  {p.name === 'Me' ? bill.payee_name || 'Host' : p.name}{p.not_drinking ? ' 🥤' : ''}{isMe ? ' (you)' : ''}
                </span>
                <span style={s.amount}>
                  {p.paid ? '✅ ' : ''}
                  {Number(p.amount_due) === 0 && ls.length > 0 ? 'Covered 💛' : inr(p.amount_due)}
                </span>
              </div>
              {ls.length === 0 && <p style={s.line}>Didn't claim anything</p>}
              {ls.map((l, j) => (
                <p key={j} style={s.line}>
                  {l.kind ? EMOJI[l.kind] + ' ' : ''}
                  {l.qty > 1 ? `${l.qty} × ` : ''}{l.name}
                  {l.had ? ` (${l.had})` : l.ways > 1 ? ` (shared ${l.ways} ways)` : ''} · {money(l.share)}
                  {l.coveredBy ? <span style={s.pink}>{`  ${l.coveredBy} pays 💛`}</span> : null}
                </p>
              ))}
              {cov.length > 0 && <p style={s.covering}>💛 Covering {cov.join(', ')}</p>}
            </div>
          );
        })}

        {tipAsk ? (
          <div style={s.overlay} role="dialog" aria-label="Add a tip" data-testid="tip-ask">
            <div style={s.sheet}>
              <p style={s.joinTitle}>💁 Add a tip for the staff?</p>
              <p style={s.youNote}>Totally optional. It goes to {leader} with your share.</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
                {[20, 50, 100].map((a) => (
                  <button key={a} onClick={() => closeTip(a)} style={s.tipChip}>₹{a}</button>
                ))}
                <input value={tipOther} onChange={(e) => setTipOther(e.target.value.replace(/[^0-9]/g, ''))} placeholder="₹ other" inputMode="numeric" style={{ ...s.joinInput, width: 90, flex: 'none' }} aria-label="Other tip" />
                {tipOther ? <button onClick={() => closeTip(Number(tipOther))} style={s.tipChip}>Add</button> : null}
              </div>
              <button onClick={() => closeTip(myTip ? 0 : null)} style={s.linkBtn}>{myTip ? 'Remove my tip' : 'Not this time'}</button>
            </div>
          </div>
        ) : null}
        <GetApp done={!!(mine && (mine.paid || mine.says_paid || claimed))} />
        <p style={s.footer}>Split fairly by what each person had · tax & service shared in proportion</p>
      </div>
    </main>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: '#0E0E12', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', color: '#F7F7F9' },
  wrap: { maxWidth: 520, margin: '0 auto', padding: '28px 18px 48px' },
  kicker: { color: '#E2FF3B', fontWeight: 800, fontSize: 12, letterSpacing: 2, margin: 0 },
  title: { fontSize: 30, fontWeight: 900, margin: '8px 0 4px' },
  sub: { color: '#9A98A6', fontSize: 14, margin: '0 0 20px' },
  box: { background: '#17161D', border: '1px solid #2A2833', borderRadius: 24, padding: 18, marginBottom: 24 },
  boxTitle: { fontWeight: 800, fontSize: 17, margin: '0 0 12px' },
  what: { fontWeight: 900, fontSize: 26, margin: '0 0 4px', lineHeight: 1.15 },
  faces: { display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 },
  faceBtn: { display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', width: 76, flexShrink: 0, padding: 0 },
  faceRing: { width: 66, height: 66, borderRadius: 33, border: '3px solid transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  faceDot: { width: 56, height: 56, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0E0E12', fontWeight: 900, fontSize: 18 },
  faceName: { fontSize: 13, fontWeight: 800, marginTop: 4, maxWidth: 74, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  chip: { border: '1px solid #2A2833', color: '#9A98A6', background: 'transparent', borderRadius: 20, padding: '8px 14px', fontSize: 15, cursor: 'pointer' },
  chipOn: { background: '#E2FF3B', color: '#0E0E12' },
  you: { marginTop: 18, borderTop: '1px solid #2A2833', paddingTop: 16, textAlign: 'center' },
  youLabel: { color: '#9A98A6', margin: 0, fontSize: 14 },
  leader: { margin: '6px 0 0', color: '#FFD36E', fontSize: 14, fontWeight: 800 },
  joinBox: { marginTop: 14, paddingTop: 12, borderTop: '1px solid #2A2A36' },
  joinTitle: { margin: '0 0 8px', fontSize: 15, fontWeight: 800, color: '#F7F7F9' },
  joinInput: { flex: 1, minWidth: 0, padding: '12px 14px', borderRadius: 14, border: '1.5px solid #3A3A48', background: '#16161D', color: '#F7F7F9', fontSize: 16 },
  joinBtn: { padding: '12px 18px', borderRadius: 14, border: 0, background: '#E2FF3B', color: '#111', fontWeight: 800, fontSize: 16, cursor: 'pointer' },
  linkBtn: { background: 'none', border: 0, color: '#C4B5FD', textDecoration: 'underline', cursor: 'pointer', fontSize: 14, padding: '4px 0' },
  fullBox: { marginTop: 14 },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 50 },
  sheet: { width: '100%', maxWidth: 480, background: '#1A1426', borderRadius: '22px 22px 0 0', padding: '20px 20px 28px', border: '1px solid #3A2560' },
  tipChip: { padding: '12px 18px', borderRadius: 999, border: '2px solid #E2FF3B', background: 'transparent', color: '#E2FF3B', fontWeight: 800, fontSize: 16, cursor: 'pointer' },
  claimPaidBtn: { display: 'block', width: '100%', marginTop: 10, marginBottom: 6, padding: '12px 14px', borderRadius: 16, border: '2px solid #E2FF3B', background: 'transparent', color: '#E2FF3B', fontSize: 15, fontWeight: 800, cursor: 'pointer' },
  youBig: { fontSize: 42, fontWeight: 900, margin: '4px 0', color: '#E2FF3B' },
  youNote: { color: '#6E6C7A', fontSize: 12, margin: '8px 0 0' },
  payBtn: { display: 'block', marginTop: 16, background: '#E2FF3B', color: '#0E0E12', fontWeight: 900, fontSize: 17, padding: '16px', borderRadius: 18, textDecoration: 'none', textAlign: 'center', borderRight: '3px solid #F7F7F9', borderBottom: '4px solid #F7F7F9' },
  copyBtn: { display: 'block', width: '100%', marginTop: 10, background: 'transparent', color: '#9A98A6', border: '1px solid #2A2833', fontSize: 14, padding: '11px 14px', borderRadius: 14, cursor: 'pointer' },
  h2: { fontSize: 18, fontWeight: 800, margin: '0 0 12px' },
  card: { background: '#17161D', borderRadius: 18, padding: 16, marginBottom: 10, border: '1px solid #2A2833' },
  cardMe: { border: '2px solid #E2FF3B' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  name: { fontWeight: 800, fontSize: 17 },
  amount: { fontWeight: 900, fontSize: 18, color: '#E2FF3B' },
  line: { color: '#9A98A6', fontSize: 14, margin: '3px 0' },
  pink: { color: '#FF4FA0', fontWeight: 600 },
  covering: { color: '#FF4FA0', fontWeight: 600, fontSize: 14, margin: '8px 0 0' },
  tagBtn: { display: 'block', width: '100%', marginTop: 14, background: 'transparent', color: '#F7F7F9', border: '1px dashed #2A2833', fontSize: 15, fontWeight: 700, padding: '12px 14px', borderRadius: 14, cursor: 'pointer' },
  tagBox: { marginTop: 16, borderTop: '1px solid #2A2833', paddingTop: 16 },
  tagRow: { border: '2px solid #2A2833', borderRadius: 22, marginBottom: 10, overflow: 'hidden', background: '#17161D' },
  tagRowOn: { borderColor: '#E2FF3B', background: 'rgba(226,255,59,0.12)' },
  tagName: { display: 'flex', alignItems: 'center', gap: 12, width: '100%', background: 'transparent', border: 'none', color: '#F7F7F9', fontSize: 15, padding: '16px', textAlign: 'left', cursor: 'pointer' },
  tagPrice: { marginLeft: 'auto', color: '#F7F7F9', fontSize: 17, fontWeight: 900 },
  box2: { width: 32, height: 32, borderRadius: 10, border: '2px solid #2A2833', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 900, flexShrink: 0, color: '#0E0E12' },
  box2On: { background: '#E2FF3B', borderColor: '#E2FF3B' },
  also: { display: 'flex', alignItems: 'center', marginTop: 6, color: '#9A98A6', fontSize: 12 },
  alsoDot: { width: 22, height: 22, borderRadius: 11, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#0E0E12', fontSize: 9, fontWeight: 900, border: '1.5px solid #17161D' },
  counter: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px 14px 60px' },
  step: { width: 32, height: 32, borderRadius: 16, border: '1px solid #E2FF3B', background: 'transparent', color: '#F7F7F9', fontSize: 18, cursor: 'pointer' },
  footer: { color: '#6E6C7A', fontSize: 12, textAlign: 'center', marginTop: 24 },
};
