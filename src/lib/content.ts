import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import GithubSlugger from 'github-slugger';
import { z } from 'zod';

const POSTS_DIR = path.join(process.cwd(), 'src/content/posts');
const NOTES_DIR = path.join(process.cwd(), 'src/content/notes');

const postSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

const noteSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

export type PostMeta = z.infer<typeof postSchema>;
export type NoteMeta = z.infer<typeof noteSchema>;

export interface Heading {
  readonly depth: 2 | 3;
  readonly slug: string;
  readonly text: string;
}

export interface Post {
  readonly slug: string;
  readonly meta: PostMeta;
  readonly content: string;
  readonly readingTime: number;
  readonly headings: readonly Heading[];
}

export interface Note {
  readonly slug: string;
  readonly meta: NoteMeta;
  readonly content: string;
}

/** Estimates reading time in minutes at 200 words/min. */
export function getReadingTime(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Formats a Date as YYYY-MM-DD. */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Extracts h2/h3 headings from raw Markdown/MDX outside fenced code blocks. */
export function extractHeadings(markdown: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inCodeBlock = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (/^```|^~~~/.test(line.trim())) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;

    const depth = match[1].length as 2 | 3;
    const rawText = match[2].replace(/[`*_~[\]]/g, '').trim();
    headings.push({
      depth,
      slug: slugger.slug(rawText),
      text: rawText,
    });
  }

  return headings;
}

async function readMdxEntries(dir: string): Promise<Array<{ slug: string; raw: string }>> {
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const results: Array<{ slug: string; raw: string }> = [];

  for (const entry of entries) {
    if (entry.isDirectory()) {
      for (const ext of ['index.mdx', 'index.md']) {
        const candidate = path.join(dir, entry.name, ext);
        try {
          const raw = await fs.readFile(candidate, 'utf8');
          results.push({ slug: entry.name, raw });
          break;
        } catch {
          // Try next extension
        }
      }
    } else if (/\.(mdx|md)$/.test(entry.name)) {
      const slug = entry.name.replace(/\.(mdx|md)$/, '');
      const raw = await fs.readFile(path.join(dir, entry.name), 'utf8');
      results.push({ slug, raw });
    }
  }

  return results;
}

/** Returns published posts sorted newest-first. */
export async function getPublishedPosts(): Promise<Post[]> {
  const entries = await readMdxEntries(POSTS_DIR);
  const posts: Post[] = [];

  for (const { slug, raw } of entries) {
    const { data, content } = matter(raw);
    const meta = postSchema.parse(data);
    if (meta.draft) continue;

    posts.push({
      slug,
      meta,
      content,
      readingTime: getReadingTime(content),
      headings: extractHeadings(content),
    });
  }

  return posts.sort((a, b) => b.meta.date.valueOf() - a.meta.date.valueOf());
}

/** Returns a single published post by slug, or null if not found. */
export async function getPostBySlug(slug: string): Promise<Post | null> {
  const posts = await getPublishedPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}

/** Returns published notes sorted newest-first. */
export async function getPublishedNotes(): Promise<Note[]> {
  const entries = await readMdxEntries(NOTES_DIR);
  const notes: Note[] = [];

  for (const { slug, raw } of entries) {
    const { data, content } = matter(raw);
    const meta = noteSchema.parse(data);
    if (meta.draft) continue;
    notes.push({ slug, meta, content });
  }

  return notes.sort((a, b) => b.meta.date.valueOf() - a.meta.date.valueOf());
}

/** Returns all unique tags with post counts, sorted alphabetically. */
export async function getAllTags(): Promise<Array<{ tag: string; count: number }>> {
  const posts = await getPublishedPosts();
  const counts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.meta.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}
