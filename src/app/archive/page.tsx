import type { Metadata } from 'next';
import { PostList } from '@/components/PostList';
import { getPublishedPosts, type Post } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Archive',
  description: 'All posts grouped by year.',
};

export default async function ArchivePage() {
  const posts = await getPublishedPosts();
  const byYear = new Map<number, Post[]>();

  for (const post of posts) {
    const year = post.meta.date.getUTCFullYear();
    byYear.set(year, [...(byYear.get(year) ?? []), post]);
  }

  const years = [...byYear.entries()].sort((a, b) => b[0] - a[0]);

  return (
    <>
      <h1>Archive</h1>
      {years.map(([year, yearPosts]) => (
        <section key={year} className="archive-year">
          <h2>{year}</h2>
          <PostList posts={yearPosts} />
        </section>
      ))}
    </>
  );
}
