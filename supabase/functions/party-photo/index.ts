// 📸 29 Dec: party photos for guests on the website (w8up.vercel.app/p/<token>).
// GET /functions/v1/party-photo?t=<party share token>&p=<photo path>
// Checks the link really belongs to that party and the photo is in it, then redirects to a
// signed link that expires in 1 hour. The storage bucket can then be private.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const token = u.searchParams.get('t') || '';
  const path = u.searchParams.get('p') || '';
  const folder = path.split('/')[0];
  if (!UUID.test(token) || !UUID.test(folder) || path.includes('..') || path.split('/').length !== 2) {
    return new Response('Not found', { status: 404 });
  }
  const { data: party } = await admin.from('parties').select('id').eq('share_token', token).eq('id', folder).maybeSingle();
  if (!party) return new Response('Not found', { status: 404 });
  const { data: photo } = await admin.from('party_photos').select('id').eq('party_id', party.id).eq('path', path).maybeSingle();
  if (!photo) return new Response('Not found', { status: 404 });
  const { data: signed, error } = await admin.storage.from('party-photos').createSignedUrl(path, 3600);
  if (error || !signed?.signedUrl) return new Response('Not found', { status: 404 });
  return new Response(null, {
    status: 302,
    headers: { Location: signed.signedUrl, 'Cache-Control': 'private, max-age=3000' },
  });
});
