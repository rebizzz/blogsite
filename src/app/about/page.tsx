import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';
import { withBase } from '@/utils/url';

export const metadata: Metadata = {
  title: 'About',
  description: 'About this blog.',
};

export default function AboutPage() {
  return (
    <>
      <h1>About</h1>
      <p>
        Welcome to {siteConfig.title} — a fast, static-first publishing setup built with Next.js,
        MDX, and Bun inside a Nix shell.
      </p>
      <p>
        Pages ship static HTML with React Server Components, Shiki syntax highlighting, a
        lightweight lightbox for figures and galleries, and click-to-load video embeds.
      </p>

      <h2>Elsewhere</h2>
      <ul className="social-list">
        {siteConfig.socials.map((s) => (
          <li key={s.label}>
            <a
              href={withBase(s.href)}
              target={s.href.startsWith('http') ? '_blank' : undefined}
              rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
