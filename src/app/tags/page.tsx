import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllTags } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Tags',
};

export default async function TagsPage() {
  const tags = await getAllTags();

  return (
    <>
      <h1>Tags</h1>
      <div className="tags">
        {tags.map(({ tag, count }) => (
          <Link key={tag} className="tag" href={`/tags/${encodeURIComponent(tag)}/`}>
            #{tag} ({count})
          </Link>
        ))}
      </div>
    </>
  );
}
