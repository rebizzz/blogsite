import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

const rawSite = (process.env.SITE_URL || process.env.CF_PAGES_URL || 'https://example.com').trim();
const site = /^https?:\/\//i.test(rawSite) ? rawSite : `https://${rawSite}`;

export default defineConfig({
  site,
  base: process.env.BASE_PATH?.trim() || undefined,
  output: 'static',
  compressHTML: true,
  build: {
    inlineStylesheets: 'always',
  },
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  integrations: [mdx()],
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
