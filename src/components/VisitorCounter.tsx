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
    const controller = new AbortController();

    void (async () => {
      try {
        const res = await fetch(`${api}?slug=${encodeURIComponent(slug)}`, {
          method: 'POST',
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (data !== null && typeof data === 'object' && 'views' in data) {
          const { views, unique } = data as { views?: unknown; unique?: unknown };
          if (typeof views === 'number') {
            setLabel(
              typeof unique === 'number'
                ? ` · ${views} views (${unique} unique)`
                : ` · ${views} views`,
            );
          }
        }
      } catch {
        // Silently ignore abort, network, or adblock failures
      }
    })();

    return () => controller.abort();
  }, [api, slug]);

  if (!api || !label) return null;
  return <span className="visitor-counter">{label}</span>;
}
