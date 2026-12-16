import type { Metadata } from 'next';
import { formatDate, getPublishedNotes } from '@/lib/content';
import { MdxContent } from '@/lib/mdx';

export const metadata: Metadata = {
  title: 'Notes',
  description: 'Short-form notes, TILs, and quick thoughts.',
};

export default async function NotesPage() {
  const notes = await getPublishedNotes();

  return (
    <>
      <h1>Notes</h1>
      <p>Short-form TILs and quick thoughts.</p>

      <div className="notes-stream">
        {notes.map((note) => (
          <article key={note.slug} className="note-card" data-pagefind-body="">
            <header className="note-header">
              <h2>{note.meta.title}</h2>
              <time dateTime={note.meta.date.toISOString()}>{formatDate(note.meta.date)}</time>
            </header>
            <div className="note-body">
              <MdxContent source={note.content} />
            </div>
            {note.meta.tags.length > 0 && (
              <div className="tags">
                {note.meta.tags.map((tag) => (
                  <span key={tag} className="tag">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
