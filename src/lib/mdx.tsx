import type { AnchorHTMLAttributes } from 'react';
import Link from 'next/link';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypePrettyCode from 'rehype-pretty-code';
import { Callout } from '@/components/Callout';
import { Figure } from '@/components/Figure';
import { Gallery } from '@/components/Gallery';
import { Video } from '@/components/Video';

function MdxLink({ href = '', children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (href.startsWith('/')) {
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  if (href.startsWith('#') || /^(mailto:|tel:)/i.test(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  if (/^(https?:|\/\/)/i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return <span {...rest}>{children}</span>;
}

const mdxComponents = {
  a: MdxLink,
  Callout,
  Figure,
  Gallery,
  Video,
};

interface MdxContentProps {
  readonly source: string;
}

export function MdxContent({ source }: MdxContentProps) {
  return (
    <MDXRemote
      source={source}
      components={mdxComponents}
      options={{
        blockJS: false,
        mdxOptions: {
          remarkPlugins: [remarkGfm],
          rehypePlugins: [
            rehypeSlug,
            [
              rehypePrettyCode,
              {
                theme: {
                  light: 'github-light',
                  dark: 'github-dark',
                },
                keepBackground: false,
              },
            ],
          ],
        },
      }}
    />
  );
}
