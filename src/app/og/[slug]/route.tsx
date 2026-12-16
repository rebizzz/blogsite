import { readFile } from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { siteConfig } from '@/config/site';
import { formatDate, getPostBySlug, getPublishedPosts } from '@/lib/content';

export const dynamic = 'force-static';

const fontsPromise = Promise.all([
  readFile(path.resolve('node_modules/@fontsource/inter/files/inter-latin-400-normal.woff')),
  readFile(path.resolve('node_modules/@fontsource/inter/files/inter-latin-700-normal.woff')),
]);

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: `${post.slug}.png` }));
}

export async function GET(
  _req: Request,
  context: { readonly params: Promise<{ readonly slug: string }> },
) {
  const { slug } = await context.params;
  const cleanSlug = slug.replace(/\.png$/, '');
  const post = await getPostBySlug(cleanSlug);
  if (!post) {
    return new Response('Not found', { status: 404 });
  }

  const [fontRegular, fontBold] = await fontsPromise;

  const svg = await satori(
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px',
        backgroundColor: '#100f0f',
        color: '#fffcf0',
        fontFamily: 'Inter',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '1072px',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '24px',
          color: '#878580',
        }}
      >
        <span>{siteConfig.title}</span>
        <span>{formatDate(post.meta.date)}</span>
      </div>
      <div
        style={{
          fontSize: '58px',
          fontWeight: 700,
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
          color: '#fffcf0',
        }}
      >
        {post.meta.title}
      </div>
      <div
        style={{
          display: 'flex',
          gap: '12px',
          fontSize: '22px',
          color: '#4385be',
        }}
      >
        {post.meta.tags.slice(0, 4).map((t) => (
          <span key={t}>#{t}</span>
        ))}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Inter', data: fontRegular, weight: 400, style: 'normal' },
        { name: 'Inter', data: fontBold, weight: 700, style: 'normal' },
      ],
    },
  );

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
