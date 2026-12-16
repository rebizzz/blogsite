import { useId, type CSSProperties } from 'react';
import { withBase } from '@/utils/url';

type GalleryItemInput = string | { readonly src: string; readonly alt?: string };

interface GalleryProps {
  readonly images: readonly GalleryItemInput[];
  readonly cols?: number;
  readonly caption?: string;
}

export function Gallery({ images = [], cols = 3, caption }: GalleryProps) {
  const galleryId = useId();
  const normalized = images.map((item) =>
    typeof item === 'string' ? { src: item, alt: '' } : { src: item.src, alt: item.alt ?? '' },
  );

  return (
    <div className="gallery">
      <div className="gallery-grid" style={{ '--gallery-cols': cols } as CSSProperties}>
        {normalized.map((item, idx) => {
          const resolvedSrc = withBase(item.src);
          return (
            <button
              key={`${resolvedSrc}-${idx}`}
              type="button"
              className="gallery-item"
              data-lightbox-src={resolvedSrc}
              data-lightbox-alt={item.alt}
              data-lightbox-group={galleryId}
              aria-label={item.alt || 'Open image'}
            >
              <img src={resolvedSrc} alt={item.alt} loading="lazy" decoding="async" />
            </button>
          );
        })}
      </div>
      {caption && <p className="gallery-caption">{caption}</p>}
    </div>
  );
}
