'use client';

import { useEffect, useState } from 'react';

const TOKENS = [
  { name: '--bg', label: 'Paper' },
  { name: '--surface', label: 'Surface' },
  { name: '--border', label: 'Border' },
  { name: '--fg', label: 'Ink' },
  { name: '--muted', label: 'Muted' },
  { name: '--accent', label: 'Accent' },
] as const;

export function ColorSwatches() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const readTokens = () => {
      const style = getComputedStyle(document.documentElement);
      const next: Record<string, string> = {};
      for (const token of TOKENS) {
        next[token.name] = style.getPropertyValue(token.name).trim();
      }
      setValues(next);
    };

    readTokens();
    const mo = new MutationObserver(readTokens);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-crt'],
    });
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', readTokens);
    return () => {
      mo.disconnect();
      media.removeEventListener('change', readTokens);
    };
  }, []);

  const copyColor = async (name: string) => {
    const val = values[name];
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(name);
      window.setTimeout(() => setCopied((prev) => (prev === name ? null : prev)), 1400);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="swatch-grid" role="group" aria-label="Active Flexoki color tokens">
      {TOKENS.map((t) => {
        const hex = values[t.name] || '';
        const isCopied = copied === t.name;
        return (
          <button
            key={t.name}
            type="button"
            className="swatch-btn"
            onClick={() => void copyColor(t.name)}
            title={`Copy ${t.name} (${hex})`}
          >
            <span className="swatch-dot" style={{ background: `var(${t.name})` }} aria-hidden="true" />
            <span className="swatch-meta">
              <strong>{t.label}</strong>
              <span>{isCopied ? 'Copied!' : hex || t.name}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
