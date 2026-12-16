'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const EXCUSES = [
  'Maybe it was piped to /dev/null.',
  'Did you forget to git add it?',
  'Inode unlinked. Have you tried /terminal/?',
  'fsck found 0 sectors matching this path.',
  'No such file or directory on this static filesystem.',
] as const;

function hashPath(path: string): number {
  let h = 0;
  for (let i = 0; i < path.length; i++) {
    h = (h * 31 + path.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export default function NotFoundPage() {
  const pathname = usePathname() || '/unknown';
  const [sudoTried, setSudoTried] = useState(false);
  const excuse = EXCUSES[hashPath(pathname) % EXCUSES.length];

  return (
    <section className="not-found">
      <p className="not-found-code">
        ENOENT (404) · no such file or directory
        <span className="term-cursor" aria-hidden="true" />
      </p>
      <h1>Page not found</h1>
      <p className="not-found-desc">{excuse}</p>

      <pre className="not-found-tty">
        <code>
          {`$ stat "${pathname}"\nstat: cannot statx '${pathname}': No such file or directory`}
        </code>
      </pre>

      {sudoTried && (
        <p className="not-found-sudo" role="status">
          [sudo] password for visitor: visitor is not in the sudoers file. This incident will be
          reported.{' '}
          <Link href="/terminal/">Boot recovery shell →</Link>
        </p>
      )}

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
        {!sudoTried && (
          <button className="btn-secondary" type="button" onClick={() => setSudoTried(true)}>
            sudo !!
          </button>
        )}
      </div>
    </section>
  );
}
