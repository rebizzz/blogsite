import type { Metadata } from 'next';
import { SocialLinks } from '@/components/SocialLinks';
import { siteConfig } from '@/config/site';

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
      <SocialLinks className="social-list" wrapInList />
    </>
  );
}
