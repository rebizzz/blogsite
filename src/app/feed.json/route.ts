import { siteConfig } from '@/config/site';
import { getPublishedPosts } from '@/lib/content';
import { getSiteUrl, withBase } from '@/utils/url';

export const dynamic = 'force-static';

export async function GET() {
  const posts = await getPublishedPosts();
  const origin = getSiteUrl();

  const feed = {
    version: 'https://jsonfeed.org/version/1.1',
    title: siteConfig.title,
    home_page_url: new URL(withBase('/'), origin).href,
    feed_url: new URL(withBase('/feed.json'), origin).href,
    description: siteConfig.description,
    authors: [{ name: siteConfig.author }],
    items: posts.map((post) => {
      const url = new URL(withBase(`/posts/${post.slug}/`), origin).href;
      return {
        id: url,
        url,
        title: post.meta.title,
        summary: post.meta.description,
        date_published: post.meta.date.toISOString(),
        tags: post.meta.tags,
      };
    }),
  };

  return Response.json(feed, {
    headers: {
      'Content-Type': 'application/feed+json; charset=utf-8',
    },
  });
}
