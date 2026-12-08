import { ogCard, ogSize, ogType, rpc, UUID } from '../../../lib/og';

export const size = ogSize;
export const contentType = ogType;
export const alt = 'Your share of the bill';

// 📤 friend's private pay link: the place only, never the amount
export default async function Image({ params }: { params: Promise<{ member: string }> }) {
  const { member } = await params;
  const b = UUID.test(member) ? await rpc<{ restaurant?: string }>('get_member_bill', { p_member: member }) : null;
  return ogCard(b && b.restaurant ? `Your share of ${b.restaurant}` : 'Your share of the bill', 'Tap to see it and pay on UPI');
}
