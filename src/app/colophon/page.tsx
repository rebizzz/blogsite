import type { Metadata } from 'next';
import Link from 'next/link';
import { ColorSwatches } from '@/components/ColorSwatches';

export const metadata: Metadata = {
  title: 'Colophon',
  description: 'How this site is built and designed.',
};

export default function ColophonPage() {
  return (
    <article className="post-content">
      <h1>Colophon</h1>
      <p className="post-meta">System specification · static-first publication</p>
      <p>
        This site is built as a fast, zero-bloat static publication with a subtle Linux
        sensibility.
      </p>

      <h2>Stack</h2>
      <ul className="spec-list">
        <li>
          <span>Framework</span>
          <span>
            Next.js App Router (<code>output: &apos;export&apos;</code>, React Server Components,
            native View Transitions)
          </span>
        </li>
        <li>
          <span>Content</span>
          <span>
            Markdown &amp; MDX via <code>next-mdx-remote</code>, <code>rehype-pretty-code</code>{' '}
            (Shiki), and build-time OG PNGs via Satori + Sharp
          </span>
        </li>
        <li>
          <span>Search</span>
          <span>
            Pagefind static index (lazy-loaded on <code>/</code> or <code>⌘K</code>)
          </span>
        </li>
        <li>
          <span>Terminal VM</span>
          <span>
            Linux 7.x WebAssembly kernel via <Link href="/terminal">unkernel</Link> + xterm.js
          </span>
        </li>
        <li>
          <span>Palette</span>
          <span>Warm ink-on-paper scale inspired by Flexoki</span>
        </li>
        <li>
          <span>Runtime &amp; Env</span>
          <span>Bun inside a reproducible Nix shell</span>
        </li>
      </ul>

      <h2>Palette</h2>
      <p>Click any swatch to copy its active CSS color token.</p>
      <ColorSwatches />
    </article>
  );
}
