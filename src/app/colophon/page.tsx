import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Colophon',
  description: 'How this site is built and designed.',
};

export default function ColophonPage() {
  return (
    <>
      <h1>Colophon</h1>
      <p>This site is built as a fast, zero-bloat static publication.</p>
      <ul>
        <li>
          <strong>Framework</strong>: Next.js App Router (static export, React Server Components,
          native View Transitions)
        </li>
        <li>
          <strong>Content</strong>: Markdown &amp; MDX via <code>next-mdx-remote</code>,{' '}
          <code>rehype-pretty-code</code> (Shiki), and build-time OG PNGs via Satori + Sharp
        </li>
        <li>
          <strong>Search</strong>: Pagefind static index (lazy-loaded on <code>/</code> or{' '}
          <code>⌘K</code>)
        </li>
        <li>
          <strong>Palette</strong>: Warm ink-on-paper scale inspired by Flexoki
        </li>
        <li>
          <strong>Runtime &amp; Env</strong>: Bun inside a reproducible Nix shell
        </li>
      </ul>
    </>
  );
}
