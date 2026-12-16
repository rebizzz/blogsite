import type { Metadata } from 'next';
import Link from 'next/link';
import { SocialLinks } from '@/components/SocialLinks';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'About this blog.',
};

export default function AboutPage() {
  return (
    <article className="post-content">
      <h1>About</h1>
      <p>
        Welcome to {siteConfig.title} — a fast, static-first publishing setup built with Next.js,
        MDX, and Bun inside a Nix shell.
      </p>
      <p>
        Pages ship static HTML with React Server Components, Shiki syntax highlighting, a
        lightweight lightbox for figures and galleries, click-to-load video embeds, and an
        in-browser Linux 7.x terminal.
      </p>
      <p>
        Explore what I&apos;m up to on <Link href="/now">/now</Link>, inspect the stack on{' '}
        <Link href="/colophon">/colophon</Link>, or boot the VM in{' '}
        <Link href="/terminal">/terminal</Link>.
      </p>

      <h2>Elsewhere</h2>
      <SocialLinks className="social-list" wrapInList />
    </article>
  );
}
