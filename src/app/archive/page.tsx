import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { formatDate, getPublishedPosts, type Post } from '@/lib/content';
import { toTransitionId } from '@/utils/url';

export const metadata: Metadata = {
  title: 'Archive',
  description: 'All posts grouped by year.',
};

type RowStyle = CSSProperties & { '--i': number };

function formatWords(count: number): string {
  return count >= 1000 ? `${(count / 1000).toFixed(1)}k` : `${count}w`;
}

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
      {years.map(([year, yearPosts]) => {
        const totalWords = yearPosts.reduce((sum, p) => sum + p.wordCount, 0);
        return (
          <section key={year} className="archive-year">
            <h2 className="archive-heading">
              <span>{year}</span>
              <span className="archive-total">
                total {yearPosts.length} · {formatWords(totalWords)}
              </span>
            </h2>
            <ul className="post-list archive-ls">
              {yearPosts.map((post, index) => {
                const rowStyle: RowStyle = { '--i': index };
                return (
                  <li key={post.slug} style={rowStyle}>
                    <span className="ls-perms" aria-hidden="true">
                      -rw-r--r--
                    </span>
                    <time className="ls-date" dateTime={post.meta.date.toISOString()}>
                      {formatDate(post.meta.date)}
                    </time>
                    <span className="ls-size" aria-label={`${post.wordCount} words`}>
                      {formatWords(post.wordCount)}
                    </span>
                    <Link
                      className="post-list-title ls-name"
                      href={`/posts/${post.slug}/`}
                      style={{ viewTransitionName: toTransitionId('post-title', post.slug) }}
                    >
                      {post.meta.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
