import type { CSSProperties } from 'react';
import Link from 'next/link';
import { formatDate, type Post } from '@/lib/content';
import { toTransitionId } from '@/utils/url';

interface PostListProps {
  readonly posts: readonly Post[];
  readonly showDescription?: boolean;
}

type PostRowStyle = CSSProperties & { '--i': number };

export function PostList({ posts, showDescription = false }: PostListProps) {
  return (
    <ul className="post-list">
      {posts.map((post, index) => {
        const rowStyle: PostRowStyle = { '--i': index };
        return (
          <li key={post.slug} style={rowStyle}>
            <Link
              className="post-list-title"
              href={`/posts/${post.slug}/`}
              style={{ viewTransitionName: toTransitionId('post-title', post.slug) }}
            >
              {post.meta.title}
            </Link>
            <div className="post-list-meta">
              {formatDate(post.meta.date)} · {post.readingTime} min read
            </div>
            {showDescription && post.meta.description && (
              <p className="post-list-desc">{post.meta.description}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
