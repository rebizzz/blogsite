import { withBase } from '@/utils/url';

interface FigureProps {
  readonly src: string;
  readonly alt?: string;
  readonly caption?: string;
  readonly priority?: boolean;
  readonly lightbox?: boolean;
  readonly wide?: boolean;
}

export function Figure({
  src,
  alt = '',
  caption,
  priority = false,
  lightbox = true,
  wide = false,
}: FigureProps) {
  const resolvedSrc = withBase(src);
  const loading = priority ? 'eager' : 'lazy';
  const fetchPriority = priority ? 'high' : 'auto';

  const img = (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
    />
  );

  return (
    <figure className={`figure${wide ? ' figure-wide' : ''}`}>
      {lightbox ? (
        <button
          type="button"
          className="figure-trigger"
          data-lightbox-src={resolvedSrc}
          data-lightbox-alt={caption || alt}
          aria-label={alt ? `View larger: ${alt}` : 'View larger image'}
        >
          {img}
        </button>
      ) : (
        img
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
