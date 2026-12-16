import Link from 'next/link';
import { PostList } from '@/components/PostList';
import { siteConfig } from '@/config/site';
import { getPublishedPosts } from '@/lib/content';

export default async function HomePage() {
  const posts = await getPublishedPosts();

  return (
    <>
      <section className="home-intro">
        <h1>{siteConfig.title}</h1>
        <p>{siteConfig.description}</p>
      </section>

      <section>
        <div className="section-head">
          <h2>Recent Posts</h2>
          <Link className="section-more" href="/posts/">
            all →
          </Link>
        </div>
        <PostList posts={posts} showDescription />
      </section>
    </>
  );
}
