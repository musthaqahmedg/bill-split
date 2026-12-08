// 📷 Read a UPI payment screenshot (GPay, PhonePe, Paytm, BHIM, bank apps) → amount, who was paid, a spend category.
// Same free Gemini model as the bill reader. Returns { amount, to, status, ref, date, cat, note } or { error }.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MODEL = 'gemini-3.5-flash-lite';
const TIMEOUT_MS = 25000;
const TRIES = 2;
const CATS = ['cab', 'snacks', 'entry', 'drinks', 'smoke', 'gift', 'parking', 'other'];

const PROMPT = `You are reading a screenshot of a payment app (Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, CRED or a bank app).
Return ONLY JSON in this exact shape:
{"is_payment":true,"amount":0,"to":"","status":"success","ref":"","date":"","cat":"other","note":""}

Rules:
- is_payment = true only if the screenshot shows ONE money payment or transfer. false for anything else (chats, bills, menus, lists of many payments).
- amount = the amount paid, a number only (no ₹, no commas). Use 0 if you cannot see it.
- to = the person or business who was paid, as shown. Use "" if missing.
- status = "success" if it was paid / completed, "failed" if failed or declined, "pending" if pending or processing. Received money (credited TO the user) is "received".
- ref = the UPI transaction ID / UTR / reference number. Use "" if missing.
- date = date and time as shown. Use "" if missing.
- cat = the most likely kind of spend, one of: cab (Uber, Ola, Rapido, auto, taxi, metro, fuel), snacks (food, restaurants, cafes, Swiggy, Zomato, tea shops, bakeries), entry (tickets, events, clubs, movies, BookMyShow), drinks (bars, pubs, liquor shops), smoke (cigarettes, paan shops), gift, parking, other.
- note = at most 5 words describing it, like "Uber ride" or "Swiggy order". Use "" if unsure.`;

async function askGemini(image: string, key: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: image } }, { text: PROMPT }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error('Gemini: ' + data.error.message);
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } finally {
    clearTimeout(timer);
  }
}

// 🛡️ Daily AI allowance per person (protects the free Gemini quota). Not signed in or over the limit → no.
// Only if the counter itself can't be reached (network / server error) do we allow, so real people aren't blocked.
async function withinDailyLimit(req: Request, kind: string, limit: number): Promise<boolean> {
  try {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/ai_quota_take`, {
      method: 'POST',
      headers: {
        apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '',
        Authorization: req.headers.get('Authorization') ?? '',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_kind: kind, p_limit: limit }),
    });
    if (res.status === 401 || res.status === 403) return false; // refused = not allowed
    if (!res.ok) return true; // database hiccup: don't block real people
    return (await res.json()) !== false;
  } catch {
    return true;
  }
}
const LIMIT_MSG = "You've scanned a lot today. Try again tomorrow, or type it in.";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { image } = await req.json();
    if (!image || typeof image !== 'string') throw new Error('No image received');
    if (image.length > 6_000_000) throw new Error('That image is too big');
    if (!(await withinDailyLimit(req, 'payment', 60))) throw new Error(LIMIT_MSG);
    const key = Deno.env.get('GEMINI_API_KEY') ?? '';

    let r: any = null;
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= TRIES && !r; attempt++) {
      try {
        r = await askGemini(image, key);
      } catch (e) {
        lastError = e;
        console.log(`read-payment: attempt ${attempt} failed: ${e instanceof Error ? e.name + ' ' + e.message : e}`);
      }
    }
    if (!r) {
      const timedOut = lastError instanceof Error && lastError.name === 'AbortError';
      throw new Error(timedOut ? 'Reading the screenshot is taking too long. Please try again in a minute.' : "Couldn't read that screenshot. Please try again.");
    }

    const amount = Math.round((Number(String(r.amount ?? '').replace(/[^0-9.]/g, '')) || 0) * 100) / 100;
    const status = ['success', 'failed', 'pending', 'received'].includes(r.status) ? r.status : 'success';
    if (r.is_payment === false || amount <= 0) {
      return json({ error: "That doesn't look like a payment screenshot. Try the screen that shows the amount paid." });
    }
    return json({
      amount,
      to: String(r.to ?? '').trim().slice(0, 60),
      status,
      ref: String(r.ref ?? '').replace(/\s/g, '').slice(0, 40),
      date: String(r.date ?? '').trim().slice(0, 40),
      cat: CATS.includes(r.cat) ? r.cat : 'other',
      note: String(r.note ?? '').trim().slice(0, 40),
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) });
  }
});

function json(body: unknown) {
  return new Response(JSON.stringify(body), { headers: { ...cors, 'Content-Type': 'application/json' } });
}
