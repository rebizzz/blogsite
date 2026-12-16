'use client';

import { useEffect, useState } from 'react';
import { siteConfig } from '@/config/site';

interface VisitorCounterProps {
  readonly slug: string;
}

export function VisitorCounter({ slug }: VisitorCounterProps) {
  const [label, setLabel] = useState('');
  const api = siteConfig.analytics.counterApiUrl;

  useEffect(() => {
    if (!api) return;
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch(`${api}?slug=${encodeURIComponent(slug)}`, { method: 'POST' });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { views?: number; unique?: number };
        if (typeof data.views === 'number' && !cancelled) {
          setLabel(
            typeof data.unique === 'number'
              ? ` · ${data.views} views (${data.unique} unique)`
              : ` · ${data.views} views`,
          );
        }
      } catch {
        // Silently ignore network/adblock failures
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [api, slug]);

  if (!api || !label) return null;
  return <span className="visitor-counter">{label}</span>;
}
