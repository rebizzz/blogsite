import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypePrettyCode from 'rehype-pretty-code';
import { Callout } from '@/components/Callout';
import { Figure } from '@/components/Figure';
import { Gallery } from '@/components/Gallery';
import { Video } from '@/components/Video';

const mdxComponents = {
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
                theme: 'github-dark',
                keepBackground: true,
              },
            ],
          ],
        },
      }}
    />
  );
}
