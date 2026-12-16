'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const CHORD_ROUTES: Record<string, string> = {
  h: '/',
  p: '/posts/',
  n: '/notes/',
  a: '/archive/',
  t: '/tags/',
  l: '/terminal/',
};

/** Lightweight Vim/Linux keyboard navigation (`gh`/`gp`/`gn`/`ga`/`gt`, `gg`/`G`, `j`/`k`/`Enter`, `?`). */
export function KeyboardNav() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let gPending = false;
    let timer: number | undefined;
    let kbIndex = -1;

    const clearPending = () => {
      gPending = false;
      window.clearTimeout(timer);
    };

    const getRows = () => [...document.querySelectorAll<HTMLElement>('.post-list li')];

    const highlightRow = (nextIndex: number) => {
      const rows = getRows();
      if (rows.length === 0) return;
      kbIndex = ((nextIndex % rows.length) + rows.length) % rows.length;
      rows.forEach((row, i) => row.classList.toggle('is-kb-active', i === kbIndex));
      rows[kbIndex].scrollIntoView({ block: 'nearest' });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;

      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';

      if (e.key === '?') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('open-shortcuts'));
        return;
      }

      if (e.key === 'j') {
        const rows = getRows();
        if (rows.length > 0) {
          e.preventDefault();
          highlightRow(kbIndex + 1);
          return;
        }
      }

      if (e.key === 'k') {
        const rows = getRows();
        if (rows.length > 0) {
          e.preventDefault();
          highlightRow(kbIndex <= 0 ? rows.length - 1 : kbIndex - 1);
          return;
        }
      }

      if (e.key === 'Enter' && kbIndex >= 0) {
        const activeLink = getRows()[kbIndex]?.querySelector<HTMLAnchorElement>('a');
        if (activeLink) {
          e.preventDefault();
          activeLink.click();
          return;
        }
      }

      if (e.key === 'G' && !gPending) {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
        return;
      }

      if (gPending) {
        clearPending();
        if (e.key === 'g') {
          window.scrollTo({ top: 0, behavior });
          return;
        }
        const route = CHORD_ROUTES[e.key];
        if (route) {
          e.preventDefault();
          router.push(route);
        }
        return;
      }

      if (e.key === 'g') {
        gPending = true;
        timer = window.setTimeout(clearPending, 900);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearPending();
      getRows().forEach((row) => row.classList.remove('is-kb-active'));
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [router, pathname]);

  return null;
}
