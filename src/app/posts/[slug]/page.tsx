import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PostEnhancements } from '@/components/PostEnhancements';
import { PostNav } from '@/components/PostNav';
import { TableOfContents } from '@/components/TableOfContents';
import { VisitorCounter } from '@/components/VisitorCounter';
import { siteConfig } from '@/config/site';
import { formatDate, getPostBySlug, getPublishedPosts } from '@/lib/content';
import { MdxContent } from '@/lib/mdx';
import { getSiteUrl, toTransitionId, withBase } from '@/utils/url';

interface PostPageProps {
  readonly params: Promise<{ readonly slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};

  const ogUrl = new URL(withBase(`/og/${post.slug}.png`), getSiteUrl()).href;

  return {
    title: post.meta.title,
    description: post.meta.description,
    openGraph: {
      title: post.meta.title,
      description: post.meta.description,
      type: 'article',
      publishedTime: post.meta.date.toISOString(),
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.meta.title,
      description: post.meta.description,
      images: [ogUrl],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const posts = await getPublishedPosts();
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) notFound();

  const post = posts[index];
  const prevPost = index < posts.length - 1 ? posts[index + 1] : null;
  const nextPost = index > 0 ? posts[index - 1] : null;

  const origin = getSiteUrl();
  const postUrl = new URL(withBase(`/posts/${post.slug}/`), origin).href;
  const ogUrl = new URL(withBase(`/og/${post.slug}.png`), origin).href;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.meta.title,
    datePublished: post.meta.date.toISOString(),
    description: post.meta.description,
    image: ogUrl,
    url: postUrl,
    author: {
      '@type': 'Person',
      name: siteConfig.author,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <div className="reading-progress" aria-hidden="true" />

      <article data-pagefind-body="">
        <h1 style={{ viewTransitionName: toTransitionId('post-title', post.slug) }}>
          {post.meta.title}
        </h1>
        <div className="post-meta">
          <time dateTime={post.meta.date.toISOString()}>{formatDate(post.meta.date)}</time>
          <span>
            {' '}
            · {post.wordCount.toLocaleString()} words · {post.readingTime} min read
          </span>
          <VisitorCounter slug={post.slug} />
        </div>

        <TableOfContents headings={post.headings} />

        <div className="post-content">
          <MdxContent source={post.content} />
        </div>

        <p className="post-eof" aria-hidden="true">
          — EOF —
        </p>

        {post.meta.tags.length > 0 && (
          <div className="tags">
            {post.meta.tags.map((tag) => (
              <Link key={tag} className="tag" href={`/tags/${encodeURIComponent(tag)}/`}>
                #{tag}
              </Link>
            ))}
          </div>
        )}

        <PostNav prevPost={prevPost} nextPost={nextPost} />

        <div className="post-back">
          <Link href="/posts/">&gt; cd ..</Link>
        </div>
      </article>

      <PostEnhancements />
    </>
  );
}
