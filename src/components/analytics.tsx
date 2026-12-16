'use client';

import { Analytics } from '@vercel/analytics/next';
import { sanitizeAnalyticsEvent } from '@/lib/analytics';

/** Client-side Vercel Web Analytics wrapper scoped to the public site layout. */
export function SiteAnalytics() {
  return <Analytics beforeSend={sanitizeAnalyticsEvent} />;
}
