'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SocialLinks } from '@/components/SocialLinks';
import { ThemeToggle } from '@/components/ThemeToggle';

const EXIT_STATES = [
  { code: 0, title: 'Exit status 0 · All systems nominal' },
  { code: 42, title: 'Exit status 42 · Answer to the Ultimate Question' },
  { code: 130, title: 'Exit status 130 · SIGINT · Interrupted by curiosity' },
  { code: 418, title: 'Exit status 418 · I’m a teapot · try :coffee in /' },
] as const;

export function SiteFooter() {
  const pathname = usePathname();
  const initialRef = useRef(true);
  const [weight, setWeight] = useState('');
  const [crt, setCrt] = useState(false);
  const [exitIdx, setExitIdx] = useState(0);

  useEffect(() => {
    setCrt(document.documentElement.getAttribute('data-crt') === 'on');
  }, []);

  const toggleCrt = useCallback(() => {
    setCrt((prev) => {
      const next = !prev;
      const root = document.documentElement;
      if (next) {
        root.setAttribute('data-crt', 'on');
        localStorage.setItem('crt', 'on');
      } else {
        root.removeAttribute('data-crt');
        localStorage.removeItem('crt');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onToggleCrt = () => toggleCrt();
    window.addEventListener('toggle-crt', onToggleCrt);
    return () => window.removeEventListener('toggle-crt', onToggleCrt);
  }, [toggleCrt]);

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

  const currentExit = EXIT_STATES[exitIdx];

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
          className={`shortcuts-trigger${crt ? ' is-crt-on' : ''}`}
          onClick={toggleCrt}
          aria-pressed={crt}
          aria-label="Toggle phosphor CRT mode"
          title="Toggle phosphor CRT mode"
        >
          [crt]
        </button>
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
        <span className="page-weight" aria-live="polite">
          <button
            type="button"
            className="exit-status-btn"
            title={currentExit.title}
            onClick={() => setExitIdx((i) => (i + 1) % EXIT_STATES.length)}
          >
            [{currentExit.code}]
          </button>
          {weight ? ` · ${weight}` : ''}
        </span>
      </div>
    </footer>
  );
}
