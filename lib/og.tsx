import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { BRAND } from './brand';

// 🖼️ Link preview card (WhatsApp, iMessage, Instagram DMs…): neon brand sign + one headline + one line.
// Never put amounts or other people's names here: previews show on lock screens and in forwarded chats.
export const ogSize = { width: 1200, height: 630 };
export const ogType = 'image/png';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://jbenotupawglvkufjkni.supabase.co';
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_sE_I9O5ZkMTnWj_SRZTebA_d31syfSV';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// read-only lookup for the preview's headline; any failure just gives the generic card
export async function rpc<T = any>(fn: string, args: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      cache: 'no-store',
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

// the app's own display font (Unbounded, SIL Open Font License: assets/fonts/OFL-Unbounded.txt)
async function fonts() {
  try {
    const dir = join(process.cwd(), 'assets/fonts');
    const [bold, mid] = await Promise.all([readFile(join(dir, 'Unbounded_800ExtraBold.ttf')), readFile(join(dir, 'Unbounded_500Medium.ttf'))]);
    return [
      { name: 'Unbounded', data: bold, weight: 800 as const, style: 'normal' as const },
      { name: 'Unbounded', data: mid, weight: 500 as const, style: 'normal' as const },
    ];
  } catch {
    return undefined; // falls back to the built-in font
  }
}

export async function ogCard(headline: string, line: string) {
  const h = clip(headline.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').trim() || BRAND.name, 42);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 90px', background: 'linear-gradient(160deg, #2a1240 0%, #0E0E12 60%)', color: '#F3F2F7', fontFamily: 'Unbounded' }}>
        <div style={{ display: 'flex', alignSelf: 'flex-start', padding: '10px 34px', border: '5px solid #7d8bff', borderRadius: 28, boxShadow: '0 0 40px rgba(88,101,255,0.6)', fontSize: 92, fontWeight: 800, letterSpacing: 6, color: '#ff8fcd' }}>
          {BRAND.upper}
        </div>
        <div style={{ display: 'flex', fontSize: 56, fontWeight: 800, marginTop: 56, lineHeight: 1.15 }}>{h}</div>
        <div style={{ display: 'flex', fontSize: 30, fontWeight: 500, color: '#c9c7d4', marginTop: 20 }}>{line}</div>
        <div style={{ display: 'flex', position: 'absolute', right: 90, bottom: 60, width: 120, height: 14, borderRadius: 7, background: '#E2FF3B' }} />
      </div>
    ),
    { ...ogSize, fonts: await fonts() },
  );
}
