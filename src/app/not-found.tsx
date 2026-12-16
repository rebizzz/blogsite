'use client';

import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <section className="not-found">
      <p className="not-found-code">
        ENOENT (404) · no such file or directory
        <span className="term-cursor" aria-hidden="true" />
      </p>
      <h1>Page not found</h1>
      <p className="not-found-desc">
        The path you requested does not exist on this filesystem.
      </p>
      <div className="not-found-actions">
        <Link className="btn-primary" href="/">
          cd ~
        </Link>
        <Link className="btn-secondary" href="/posts/">
          Browse posts
        </Link>
        <button
          className="btn-secondary"
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-search'))}
        >
          Search site
        </button>
      </div>
    </section>
  );
}
