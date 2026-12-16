import type { Metadata } from 'next';
import { LinuxTerminal } from '@/components/LinuxTerminal';
import { formatDate, getAllTags, getPublishedNotes, getPublishedPosts } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Terminal',
  description: 'Interactive Linux 7.x WebAssembly kernel running in your browser.',
};

export default async function TerminalPage() {
  const [posts, notes, tags] = await Promise.all([
    getPublishedPosts(),
    getPublishedNotes(),
    getAllTags(),
  ]);

  const terminalPosts = posts.map((p) => ({
    slug: p.slug,
    title: p.meta.title,
    date: formatDate(p.meta.date),
    wordCount: p.wordCount,
    readingTime: p.readingTime,
    tags: p.meta.tags,
    content: p.content,
  }));

  const terminalNotes = notes.map((n) => ({
    slug: n.slug,
    title: n.meta.title,
    date: formatDate(n.meta.date),
    tags: n.meta.tags,
    content: n.content,
  }));

  return (
    <>
      <h1>Terminal</h1>
      <p className="post-meta">
        Real Linux 7.x kernel compiled to WebAssembly via{' '}
        <a href="https://github.com/pithings/unkernel" target="_blank" rel="noopener noreferrer">
          unkernel
        </a>{' '}
        — blog files mounted at <code>/mnt/blog</code>.
      </p>
      <LinuxTerminal posts={terminalPosts} notes={terminalNotes} tags={tags} />
    </>
  );
}
