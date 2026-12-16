import type { Heading } from '@/lib/content';

interface TableOfContentsProps {
  readonly headings: readonly Heading[];
}

export function TableOfContents({ headings }: TableOfContentsProps) {
  if (headings.length < 2) return null;

  return (
    <aside className="toc" aria-label="Table of contents">
      <details open>
        <summary>Contents</summary>
        <ul>
          {headings.map((h) => (
            <li key={h.slug} className={`toc-depth-${h.depth}`}>
              <a href={`#${h.slug}`} data-toc-link={h.slug}>
                {h.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </aside>
  );
}
