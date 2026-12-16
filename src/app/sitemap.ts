import type { MetadataRoute } from 'next';
import { getAllTags, getPublishedPosts } from '@/lib/content';
import { getSiteUrl, withBase } from '@/utils/url';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteUrl();
  const [posts, tags] = await Promise.all([getPublishedPosts(), getAllTags()]);

  const staticRoutes = [
    '/',
    '/posts/',
    '/notes/',
    '/archive/',
    '/tags/',
    '/terminal/',
    '/about/',
    '/now/',
    '/colophon/',
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: new URL(withBase(route), origin).href,
    })),
    ...posts.map((post) => ({
      url: new URL(withBase(`/posts/${post.slug}/`), origin).href,
      lastModified: post.meta.date,
    })),
    ...tags.map(({ tag }) => ({
      url: new URL(withBase(`/tags/${encodeURIComponent(tag)}/`), origin).href,
    })),
  ];
}
