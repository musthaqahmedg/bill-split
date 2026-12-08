import { ogCard, ogSize, ogType } from '../lib/og';
import { BRAND } from '../lib/brand';

export const size = ogSize;
export const contentType = ogType;
export const alt = `${BRAND.name}: only pay for what you owe`;

export default async function Image() {
  return ogCard('Only pay for what you owe.', BRAND.tagline);
}
