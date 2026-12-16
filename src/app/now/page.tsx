import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Now',
  description: 'What I am focused on right now.',
};

export default function NowPage() {
  return (
    <article className="post-content">
      <h1>Now</h1>
      <p className="post-meta">
        <span className="terminal-dot is-ready" aria-hidden="true" />
        <span>Updated 2026-12-02 · active</span>
      </p>
      <p>
        Currently setting up this minimal, fast-rendering publishing space and writing notes on
        systems, tooling, and clean web interfaces.
      </p>
      <h2>Current Focus</h2>
      <ul>
        <li>
          Writing short-form notes in <Link href="/notes">/notes</Link> and essays in{' '}
          <Link href="/posts">/posts</Link>
        </li>
        <li>Keeping page weight minimal with static HTML, Shiki highlighting, and clean CSS</li>
        <li>
          Experimenting with an in-browser Linux 7.x VM in <Link href="/terminal">/terminal</Link>
        </li>
      </ul>
    </article>
  );
}
