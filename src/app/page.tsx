import { PostList } from '@/components/PostList';
import { siteConfig } from '@/config/site';
import { getPublishedPosts } from '@/lib/content';

export default async function HomePage() {
  const posts = await getPublishedPosts();

  return (
    <>
      <h1>{siteConfig.title}</h1>
      <p>{siteConfig.description}</p>

      <h2>Recent Posts</h2>
      <PostList posts={posts} showDescription />
    </>
  );
}
