import type { MetadataRoute } from 'next';
import { getSiteUrl, withBase } from '@/utils/url';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const sitemapUrl = new URL(withBase('/sitemap.xml'), getSiteUrl()).href;
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: sitemapUrl,
  };
}
