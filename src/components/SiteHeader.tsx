'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { siteConfig } from '@/config/site';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/posts/', label: 'Posts' },
  { href: '/notes/', label: 'Notes' },
  { href: '/archive/', label: 'Archive' },
  { href: '/tags/', label: 'Tags' },
  { href: '/about/', label: 'About' },
] as const;

function normalizeRoute(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const current = normalizeRoute(pathname);
  const navRef = useRef<HTMLElement>(null);

  const isActive = (href: string) => {
    const clean = normalizeRoute(href);
    return clean === '/' ? current === '/' : current === clean || current.startsWith(`${clean}/`);
  };

  const measureIndicator = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const active = nav.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!active) {
      nav.style.setProperty('--nav-w', '0');
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    nav.style.setProperty('--nav-x', `${activeRect.left - navRect.left}px`);
    nav.style.setProperty('--nav-y', `${activeRect.bottom - navRect.top + 2}px`);
    nav.style.setProperty('--nav-w', `${activeRect.width}`);
  }, []);

  useLayoutEffect(() => {
    measureIndicator();
    const nav = navRef.current;
    if (!nav || nav.dataset.ready) return;
    const rafId = window.requestAnimationFrame(() => {
      nav.dataset.ready = 'true';
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [current, measureIndicator]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const ro = new ResizeObserver(measureIndicator);
    ro.observe(nav);
    void document.fonts?.ready.then(measureIndicator);
    return () => ro.disconnect();
  }, [measureIndicator]);

  return (
    <header className="site-header">
      <Link className="site-title" href="/">
        <span className="site-prompt" aria-hidden="true">
          ~/
        </span>
        {siteConfig.title}
        <span className="term-cursor" aria-hidden="true" />
      </Link>
      <nav ref={navRef} className="site-nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
        <button
          className="search-trigger"
          type="button"
          id="search-open-btn"
          aria-label="Search (/)"
          onClick={() => window.dispatchEvent(new CustomEvent('open-search'))}
        >
          Search <kbd>/</kbd>
        </button>
        <ThemeToggle />
      </nav>
    </header>
  );
}
