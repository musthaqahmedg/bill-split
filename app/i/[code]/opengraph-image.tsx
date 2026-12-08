import { ogCard, ogSize, ogType, rpc } from '../../../lib/og';
import { BRAND } from '../../../lib/brand';

export const size = ogSize;
export const contentType = ogType;
export const alt = `Join ${BRAND.name}`;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const d = /^[A-Z2-9]{6}$/.test(code) ? await rpc<{ name?: string }>('invite_info', { p_code: code }) : null;
  return ogCard(`${(d && d.name) || 'A friend'} invited you`, BRAND.tagline);
}
