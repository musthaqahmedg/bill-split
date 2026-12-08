import { ogCard, ogSize, ogType, rpc, UUID } from '../../../lib/og';

export const size = ogSize;
export const contentType = ogType;
export const alt = "You're invited";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = UUID.test(token) ? await rpc<{ title?: string; party_date?: string }>('get_shared_party', { p_token: token }) : null;
  return ogCard((p && p.title) || "You're invited", p && p.party_date ? `You're invited · ${p.party_date}` : "You're invited. Tap to say if you're coming");
}
