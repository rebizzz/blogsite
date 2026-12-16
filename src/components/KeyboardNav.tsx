'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { printConsoleBanner } from '@/lib/easterEggs';

const CHORD_ROUTES: Record<string, string> = {
  h: '/',
  p: '/posts/',
  n: '/notes/',
  a: '/archive/',
  t: '/tags/',
  l: '/terminal/',
};

const KONAMI_SEQ = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

/** Lightweight Vim/Linux keyboard navigation (`gh`/`gp`/`gn`/`ga`/`gt`/`gl`, `gg`/`G`, `j`/`k`/`Enter`, `?`, Konami). */
export function KeyboardNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [whichKey, setWhichKey] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    printConsoleBanner();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let gPending = false;
    let timer: number | undefined;
    let kbIndex = -1;
    let konamiIdx = 0;

    const clearPending = () => {
      gPending = false;
      setWhichKey(false);
      window.clearTimeout(timer);
    };

    const getRows = () =>
      [...document.querySelectorAll<HTMLElement>('.post-list li, .note-card')];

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

      // Konami sequence check
      const keyNorm = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (keyNorm === KONAMI_SEQ[konamiIdx]) {
        konamiIdx += 1;
        if (konamiIdx === KONAMI_SEQ.length) {
          konamiIdx = 0;
          const root = document.documentElement;
          const nextRoot = root.getAttribute('data-root') !== 'true';
          if (nextRoot) root.setAttribute('data-root', 'true');
          else root.removeAttribute('data-root');
          window.dispatchEvent(new CustomEvent('toggle-root', { detail: nextRoot }));
          setToast(
            nextRoot
              ? '[sudo] uid=0(root) · elevated prompt · Konami again to exit'
              : '[sudo] dropped privileges · back to uid=1000',
          );
          return;
        }
      } else {
        konamiIdx = keyNorm === KONAMI_SEQ[0] ? 1 : 0;
      }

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
        setWhichKey(true);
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

  return (
    <>
      {whichKey && (
        <div className="which-key-hud" role="status" aria-live="polite">
          <span>g →</span>
          <kbd>h</kbd> home
          <kbd>p</kbd> posts
          <kbd>n</kbd> notes
          <kbd>a</kbd> archive
          <kbd>t</kbd> tags
          <kbd>l</kbd> terminal
          <kbd>g</kbd> top
        </div>
      )}
      {toast && (
        <div className="kernel-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
