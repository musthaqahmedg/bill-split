'use client';
// 🔑 24 Dec: Google sign-in comes back here (an https address Supabase always accepts),
// and this page hands the login straight to the app (Expo Go while testing, w8up:// in the real app).
import { useEffect, useState } from 'react';

// only ever forward to our own app, never to another website
const SAFE = /^(w8up|opyo|vaybee|billsplitmobile|exp|exps):\/\//i;

export default function AuthReturn() {
  const [target, setTarget] = useState('');
  useEffect(() => {
    const to = new URLSearchParams(window.location.search).get('to') || 'w8up://auth';
    if (!SAFE.test(to)) return;
    // the login comes as #access_token=… (or ?code=…): pass it on unchanged
    const code = new URLSearchParams(window.location.search).get('code');
    const url = to + (window.location.hash || (code ? `${to.includes('?') ? '&' : '?'}code=${encodeURIComponent(code)}` : ''));
    setTarget(url);
    window.location.replace(url);
  }, []);
  return (
    <main style={{ minHeight: '100vh', background: '#14042E', color: '#F7F7F9', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', padding: 24, textAlign: 'center' }}>
      <div style={{ fontSize: 40 }}>🌙</div>
      <h1 style={{ fontSize: 22, margin: '12px 0 6px' }}>Opening W8UP…</h1>
      <p style={{ color: '#CBC0E0', fontSize: 15, margin: 0 }}>You're signed in. Taking you back to the app.</p>
      {target ? (
        <a href={target} style={{ marginTop: 22, background: '#E2FF3B', color: '#0E0321', fontWeight: 800, padding: '14px 26px', borderRadius: 26, textDecoration: 'none' }}>
          Open the app
        </a>
      ) : null}
    </main>
  );
}
