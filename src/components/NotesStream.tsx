'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';

interface NoteItem {
  readonly slug: string;
  readonly title: string;
  readonly dateIso: string;
  readonly dateLabel: string;
  readonly tags: readonly string[];
  readonly body: ReactNode;
}

type CardStyle = CSSProperties & { '--i': number };

export function NotesStream({ notes }: { readonly notes: readonly NoteItem[] }) {
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const visibleNotes = activeTag
    ? notes.filter((note) => note.tags.includes(activeTag))
    : notes;

  return (
    <>
      {activeTag && (
        <div className="notes-filter-bar">
          <span>
            Filtering by <strong>#{activeTag}</strong> ({visibleNotes.length})
          </span>
          <button type="button" className="notes-filter-clear" onClick={() => setActiveTag(null)}>
            clear
          </button>
        </div>
      )}

      <div className="notes-stream">
        {visibleNotes.map((note, index) => {
          const cardStyle: CardStyle = { '--i': index };
          return (
            <article
              key={note.slug}
              id={note.slug}
              className="note-card"
              style={cardStyle}
              data-pagefind-body=""
            >
              <header className="note-header">
                <h2>
                  {note.title}
                  <a
                    className="heading-anchor"
                    href={`#${note.slug}`}
                    aria-label={`Link to ${note.title}`}
                  >
                    #
                  </a>
                </h2>
                <time dateTime={note.dateIso}>{note.dateLabel}</time>
              </header>
              <div className="note-body">{note.body}</div>
              {note.tags.length > 0 && (
                <div className="tags">
                  {note.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`tag tag-btn${activeTag === tag ? ' is-selected' : ''}`}
                      onClick={() => setActiveTag((prev) => (prev === tag ? null : tag))}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
