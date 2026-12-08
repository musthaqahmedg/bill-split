import { ogCard, ogSize, ogType, rpc, UUID } from '../../../lib/og';

export const size = ogSize;
export const contentType = ogType;
export const alt = 'The bill, split fairly';

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const b = UUID.test(token) ? await rpc<{ restaurant?: string }>('get_shared_bill', { p_token: token }) : null;
  return ogCard((b && b.restaurant) || 'The bill', 'Tap your name to see your share');
}
