import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostList } from '@/components/PostList';
import { getAllTags, getPublishedPosts } from '@/lib/content';

interface TagPageProps {
  readonly params: Promise<{ readonly tag: string }>;
}

export async function generateStaticParams() {
  const tags = await getAllTags();
  return tags.map(({ tag }) => ({ tag }));
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag } = await params;
  return { title: `#${tag}` };
}

export default async function TagPage({ params }: TagPageProps) {
  const { tag } = await params;
  const posts = (await getPublishedPosts()).filter((p) => p.meta.tags.includes(tag));
  if (posts.length === 0) notFound();

  return (
    <>
      <h1>#{tag}</h1>
      <PostList posts={posts} />
    </>
  );
}
