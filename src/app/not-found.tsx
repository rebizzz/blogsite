'use client';

import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <section className="not-found">
      <p className="not-found-code">404</p>
      <h1>Page not found</h1>
      <p className="not-found-desc">
        The page you requested does not exist or may have moved.
      </p>
      <div className="not-found-actions">
        <Link className="btn-primary" href="/">
          Back to home
        </Link>
        <Link className="btn-secondary" href="/posts">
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
