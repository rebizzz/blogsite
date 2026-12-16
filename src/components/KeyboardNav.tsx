'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const CHORD_ROUTES: Record<string, string> = {
  h: '/',
  p: '/posts/',
  n: '/notes/',
  a: '/archive/',
  t: '/tags/',
};

/** Lightweight Vim/Linux `g`-chord navigation (`gh`, `gp`, `gn`, `ga`, `gt`, `gg`, `G`). */
export function KeyboardNav() {
  const router = useRouter();

  useEffect(() => {
    let gPending = false;
    let timer: number | undefined;

    const clearPending = () => {
      gPending = false;
      window.clearTimeout(timer);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;

      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';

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
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [router]);

  return null;
}
