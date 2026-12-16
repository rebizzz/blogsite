import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { BackToTop } from '@/components/BackToTop';
import { KeyboardNav } from '@/components/KeyboardNav';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Lightbox } from '@/components/Lightbox';
import { PageTransition } from '@/components/PageTransition';
import { SearchModal } from '@/components/SearchModal';
import { siteConfig } from '@/config/site';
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
    },
  },
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    type: 'website',
  },
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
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
        <SearchModal />
      </body>
    </html>
  );
}
