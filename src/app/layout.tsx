import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BackToTop } from '@/components/BackToTop';
import { KeyboardNav } from '@/components/KeyboardNav';
import { Lightbox } from '@/components/Lightbox';
import { PageTransition } from '@/components/PageTransition';
import { SearchModal } from '@/components/SearchModal';
import { ShortcutsModal } from '@/components/ShortcutsModal';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { siteConfig } from '@/config/site';
import { getAllTags, getPublishedPosts } from '@/lib/content';
import { getSiteUrl, withBase } from '@/utils/url';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './globals.css';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.title}`,
  },
  description: siteConfig.description,
  icons: {
    icon: withBase('/favicon.svg'),
  },
  alternates: {
    types: {
      'application/rss+xml': [{ url: withBase('/rss.xml'), title: siteConfig.title }],
      'application/feed+json': [{ url: withBase('/feed.json'), title: siteConfig.title }],
    },
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    type: 'website',
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}if(localStorage.getItem('crt')==='on'){document.documentElement.setAttribute('data-crt','on');}}catch(e){}})();`;

export default async function RootLayout({ children }: { readonly children: ReactNode }) {
  const [tags, posts] = await Promise.all([getAllTags(), getPublishedPosts()]);
  const postSlugs = posts.map((p) => p.slug);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>
          <PageTransition>{children}</PageTransition>
        </main>
        <SiteFooter />
        <BackToTop />
        <KeyboardNav />
        <Lightbox />
        <SearchModal tags={tags} postSlugs={postSlugs} />
        <ShortcutsModal />
      </body>
    </html>
  );
}
