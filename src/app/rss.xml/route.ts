import { siteConfig } from '@/config/site';
import { getPublishedPosts } from '@/lib/content';
import { getSiteUrl, withBase } from '@/utils/url';

export const dynamic = 'force-static';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const posts = await getPublishedPosts();
  const origin = getSiteUrl();
  const homeUrl = new URL(withBase('/'), origin).href;
  const stylesheetHref = withBase('/rss.xsl');

  const itemsXml = posts
    .map((post) => {
      const link = new URL(withBase(`/posts/${post.slug}/`), origin).href;
      const desc = post.meta.description
        ? `<description>${escapeXml(post.meta.description)}</description>`
        : '';
      const categories = post.meta.tags
        .map((tag) => `<category>${escapeXml(tag)}</category>`)
        .join('');
      return `<item><title>${escapeXml(post.meta.title)}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid>${desc}${categories}<pubDate>${post.meta.date.toUTCString()}</pubDate></item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?><?xml-stylesheet href="${escapeXml(stylesheetHref)}" type="text/xsl"?><rss version="2.0"><channel><title>${escapeXml(siteConfig.title)}</title><description>${escapeXml(siteConfig.description)}</description><link>${escapeXml(homeUrl)}</link>${itemsXml}</channel></rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
