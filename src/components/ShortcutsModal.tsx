'use client';

import { useEffect, useRef } from 'react';

const SHORTCUTS = [
  { group: 'Search & Commands', items: [
    { keys: '/  or  ⌘K', desc: 'Open search & command palette' },
    { keys: '#', desc: 'Filter tags inside search' },
    { keys: ':', desc: 'Run commands (:theme, :rss, :top)' },
    { keys: '?', desc: 'Toggle this cheatsheet' },
  ]},
  { group: 'Navigation (g-chords)', items: [
    { keys: 'g h', desc: 'Go to Home' },
    { keys: 'g p', desc: 'Go to Posts' },
    { keys: 'g n', desc: 'Go to Notes' },
    { keys: 'g a', desc: 'Go to Archive' },
    { keys: 'g t', desc: 'Go to Tags' },
    { keys: 'g l', desc: 'Go to Terminal (Linux VM)' },
  ]},
  { group: 'Lists & Reading', items: [
    { keys: 'j / k', desc: 'Next / previous post in list' },
    { keys: '↵', desc: 'Open highlighted post' },
    { keys: 'g g / G', desc: 'Scroll to top / bottom' },
  ]},
] as const;

export function ShortcutsModal() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onOpen = () => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (dialog.open) dialog.close();
      else dialog.showModal();
    };
    window.addEventListener('open-shortcuts', onOpen);
    return () => window.removeEventListener('open-shortcuts', onOpen);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="search-modal shortcuts-modal"
      aria-label="Keyboard shortcuts"
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      <div className="search-box">
        <span className="search-prompt" aria-hidden="true">
          $
        </span>
        <span className="shortcuts-title">man keybindings</span>
        <button
          className="search-close"
          type="button"
          aria-label="Close"
          onClick={() => dialogRef.current?.close()}
        >
          Esc
        </button>
      </div>
      <div className="shortcuts-body">
        {SHORTCUTS.map((section) => (
          <div key={section.group} className="shortcuts-group">
            <h3>{section.group}</h3>
            <ul>
              {section.items.map((item) => (
                <li key={item.keys}>
                  <span>{item.desc}</span>
                  <kbd>{item.keys}</kbd>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </dialog>
  );
}
