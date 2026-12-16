import type { Metadata } from 'next';
import { NotesStream } from '@/components/NotesStream';
import { formatDate, getPublishedNotes } from '@/lib/content';
import { MdxContent } from '@/lib/mdx';

export const metadata: Metadata = {
  title: 'Notes',
  description: 'Short-form notes, TILs, and quick thoughts.',
};

export default async function NotesPage() {
  const notes = await getPublishedNotes();

  const items = notes.map((note) => ({
    slug: note.slug,
    title: note.meta.title,
    dateIso: note.meta.date.toISOString(),
    dateLabel: formatDate(note.meta.date),
    tags: note.meta.tags,
    body: <MdxContent source={note.content} />,
  }));

  return (
    <>
      <h1>Notes</h1>
      <p>Short-form TILs and quick thoughts.</p>
      <NotesStream notes={items} />
    </>
  );
}
