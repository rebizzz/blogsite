'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SocialLinks } from '@/components/SocialLinks';
import { ThemeToggle } from '@/components/ThemeToggle';

export function SiteFooter() {
  const pathname = usePathname();
  const initialRef = useRef(true);
  const [weight, setWeight] = useState('');

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      let bytes = 0;
      if (initialRef.current) {
        initialRef.current = false;
        const nav = performance.getEntriesByType('navigation')[0];
        if (nav instanceof PerformanceNavigationTiming && nav.transferSize > 0) {
          bytes = nav.transferSize;
        }
      }
      if (!bytes) {
        bytes = new Blob([document.documentElement.outerHTML]).size;
      }
      setWeight(`${(bytes / 1024).toFixed(1)} KB`);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  return (
    <footer className="site-footer">
      <div className="footer-links">
        <Link href="/now/">/now</Link>
        <Link href="/colophon/">/colophon</Link>
        <span className="footer-sep" aria-hidden="true">
          |
        </span>
        <SocialLinks />
      </div>
      <div className="footer-meta">
        <ThemeToggle />
        <button
          type="button"
          className="shortcuts-trigger"
          onClick={() => window.dispatchEvent(new CustomEvent('open-shortcuts'))}
          aria-label="Keyboard shortcuts (?)"
          title="Keyboard shortcuts (?)"
        >
          [?]
        </button>
        <span className="footer-sep" aria-hidden="true">
          |
        </span>
        <span className="page-weight" title="Exit status 0 · Approximate rendered document weight">
          [0]{weight ? ` · ${weight}` : ''}
        </span>
      </div>
    </footer>
  );
}
