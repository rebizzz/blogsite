import Link from 'next/link';
import type { Post } from '@/lib/content';

interface PostNavProps {
  readonly prevPost: Post | null;
  readonly nextPost: Post | null;
}

export function PostNav({ prevPost, nextPost }: PostNavProps) {
  if (!prevPost && !nextPost) return null;

  return (
    <nav className="post-nav" aria-label="Post navigation">
      {prevPost ? (
        <Link className="post-nav-link prev" href={`/posts/${prevPost.slug}/`}>
          <span>← Previous</span>
          <strong>{prevPost.meta.title}</strong>
        </Link>
      ) : (
        <span />
      )}
      {nextPost && (
        <Link className="post-nav-link next" href={`/posts/${nextPost.slug}/`}>
          <span>Next →</span>
          <strong>{nextPost.meta.title}</strong>
        </Link>
      )}
    </nav>
  );
}
