import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { siteConfig } from '../config/site';
import { getPublishedPosts } from '../utils/posts';
import { withBase } from '../utils/url';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();
  const baseUrl = new URL(withBase('/'), context.site ?? 'https://example.com').href;

  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site: baseUrl,
    stylesheet: withBase('/rss.xsl'),
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: withBase(`/posts/${post.id}/`),
    })),
  });
}
