'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type ThemeMode = 'system' | 'light' | 'dark';

const ORDER: readonly ThemeMode[] = ['system', 'light', 'dark'];
const LABELS: Record<ThemeMode, string> = {
  system: 'auto',
  light: 'light',
  dark: 'dark',
};

function applyThemeDom(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'system') {
    root.removeAttribute('data-theme');
    localStorage.removeItem('theme');
  } else {
    root.setAttribute('data-theme', mode);
    localStorage.setItem('theme', mode);
  }
}

export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<ThemeMode>('system');

  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') {
      setMode(saved);
    }
  }, []);

  const switchTheme = useCallback((next: ThemeMode, originEl?: HTMLElement | null) => {
    const update = () => {
      applyThemeDom(next);
      setMode(next);
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (reducedMotion || typeof doc.startViewTransition !== 'function') {
      update();
      return;
    }

    const rect = (originEl ?? btnRef.current)?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 0;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(update);
    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: 380,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    });
  }, []);

  useEffect(() => {
    const onSetTheme = (e: Event) => {
      const detail = (e as CustomEvent<ThemeMode>).detail;
      if (detail === 'system' || detail === 'light' || detail === 'dark') {
        switchTheme(detail, btnRef.current);
      }
    };
    window.addEventListener('set-theme', onSetTheme);
    return () => window.removeEventListener('set-theme', onSetTheme);
  }, [switchTheme]);

  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];
    switchTheme(next, btnRef.current);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className="theme-toggle"
      onClick={cycle}
      aria-label={`Theme: ${LABELS[mode]} (click to cycle)`}
      title={`Theme: ${LABELS[mode]}`}
    >
      <span className="theme-dot" aria-hidden="true" />
      <span>{LABELS[mode]}</span>
    </button>
  );
}
