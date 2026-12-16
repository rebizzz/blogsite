'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface LightboxItem {
  readonly src: string;
  readonly alt: string;
}

export function Lightbox() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<readonly LightboxItem[]>([]);
  const [index, setIndex] = useState(0);

  const step = useCallback(
    (delta: number) => {
      setIndex((prev) => (items.length > 1 ? (prev + delta + items.length) % items.length : prev));
    },
    [items.length],
  );

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const trigger = target?.closest<HTMLElement>('[data-lightbox-src]');
      if (!trigger) return;
      e.preventDefault();

      const group = trigger.dataset.lightboxGroup;
      const elements = group
        ? [...document.querySelectorAll<HTMLElement>(`[data-lightbox-group="${CSS.escape(group)}"]`)]
        : [trigger];

      const nextItems = elements.map((el) => ({
        src: el.dataset.lightboxSrc || '',
        alt: el.dataset.lightboxAlt || '',
      }));

      setItems(nextItems);
      setIndex(Math.max(0, elements.indexOf(trigger)));

      const dialog = dialogRef.current;
      if (dialog && !dialog.open) dialog.showModal();
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!dialogRef.current?.open) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [step]);

  const current = items[index];
  const hasGroup = items.length > 1;

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      id="site-lightbox"
      aria-label="Image preview"
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      <button
        className="lightbox-close"
        type="button"
        aria-label="Close"
        onClick={() => dialogRef.current?.close()}
      >
        ×
      </button>
      <button
        className="lightbox-nav lightbox-prev"
        type="button"
        aria-label="Previous image"
        hidden={!hasGroup}
        onClick={(e) => {
          e.stopPropagation();
          step(-1);
        }}
      >
        ‹
      </button>
      {current && <img src={current.src} alt={current.alt} />}
      <button
        className="lightbox-nav lightbox-next"
        type="button"
        aria-label="Next image"
        hidden={!hasGroup}
        onClick={(e) => {
          e.stopPropagation();
          step(1);
        }}
      >
        ›
      </button>
      {current?.alt && <p className="lightbox-caption">{current.alt}</p>}
      <span className="sr-only" aria-live="polite">
        {hasGroup ? `Image ${index + 1} of ${items.length}` : ''}
      </span>
    </dialog>
  );
}
