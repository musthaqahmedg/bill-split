import type { Metadata } from 'next';
import Script from 'next/script';
import ClassicSplit from './ClassicSplit';
import { BRAND } from '../../lib/brand';

export const metadata: Metadata = {
  title: `${BRAND.name} · Classic web split`,
  description: 'The original web bill splitter: upload a receipt, pick items, settle up.',
  robots: { index: false, follow: false },
};

// 🗂️ The original Phase 1 web tool, kept here. Razorpay loads only on this page now.
export default function ClassicPage() {
  return (
    <>
      <ClassicSplit />
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    </>
  );
}
