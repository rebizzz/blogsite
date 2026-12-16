'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { siteConfig } from '@/config/site';
import { withBase } from '@/utils/url';

export function SiteFooter() {
  const pathname = usePathname();
  const [weight, setWeight] = useState('');

  useEffect(() => {
    const nav = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    const bytes = nav?.transferSize || document.documentElement.outerHTML.length;
    setWeight(`${(bytes / 1024).toFixed(1)} KB`);
  }, [pathname]);

  return (
    <footer className="site-footer">
      <div className="footer-links">
        <Link href="/now">/now</Link>
        <Link href="/colophon">/colophon</Link>
        {siteConfig.socials.map((s) => (
          <a
            key={s.label}
            href={withBase(s.href)}
            target={s.href.startsWith('http') ? '_blank' : undefined}
            rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
          >
            {s.label}
          </a>
        ))}
      </div>
      <span className="page-weight" title="Approximate rendered document weight">
        {weight}
      </span>
    </footer>
  );
}
