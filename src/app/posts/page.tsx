import type { Metadata } from 'next';
import { PostList } from '@/components/PostList';
import { getPublishedPosts } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Posts',
};

export default async function PostsPage() {
  const posts = await getPublishedPosts();

  return (
    <>
      <h1>Posts</h1>
      <PostList posts={posts} />
    </>
  );
}
