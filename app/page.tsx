import type { Metadata } from 'next';
import Landing from './Landing';
import { BRAND } from '../lib/brand';

export const metadata: Metadata = {
  title: `${BRAND.name} · Only pay for what you owe`,
  description: `${BRAND.tagline} Scan the bill, everyone taps what they had, and each friend pays their own share on UPI.`,
};

// 🏠 Home page for the app (the old Phase 1 web tool now lives at /classic)
export default function Home() {
  return <Landing />;
}
