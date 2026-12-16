'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { siteConfig } from '@/config/site';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/posts', label: 'Posts' },
  { href: '/notes', label: 'Notes' },
  { href: '/archive', label: 'Archive' },
  { href: '/tags', label: 'Tags' },
  { href: '/about', label: 'About' },
] as const;

function normalizeRoute(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

export function SiteHeader() {
  const pathname = usePathname() ?? '/';
  const current = normalizeRoute(pathname);

  const isActive = (href: string) =>
    href === '/' ? current === '/' : current === href || current.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <Link className="site-title" href="/">
        {siteConfig.title}
      </Link>
      <nav className="site-nav" aria-label="Primary">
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
      </nav>
    </header>
  );
}
