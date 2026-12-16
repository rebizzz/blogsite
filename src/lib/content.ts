import fs from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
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

type PostMeta = z.infer<typeof postSchema>;
type NoteMeta = z.infer<typeof noteSchema>;

export interface Heading {
  readonly depth: 2 | 3;
  readonly slug: string;
  readonly text: string;
}

export interface Post {
  readonly slug: string;
  readonly meta: PostMeta;
  readonly content: string;
  readonly wordCount: number;
  readonly readingTime: number;
  readonly headings: readonly Heading[];
}

interface Note {
  readonly slug: string;
  readonly meta: NoteMeta;
  readonly content: string;
}

function getWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function getReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 200));
}

/** Formats a Date as YYYY-MM-DD in UTC. */
export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function extractHeadings(markdown: string): Heading[] {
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

    const depth: 2 | 3 = match[1].length === 2 ? 2 : 3;
    const rawText = match[2]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[`*_~]/g, '')
      .trim();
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
  const seenSlugs = new Set<string>();

  for (const entry of entries) {
    if (entry.isDirectory()) {
      for (const ext of ['index.mdx', 'index.md']) {
        const candidate = path.join(dir, entry.name, ext);
        try {
          const raw = await fs.readFile(candidate, 'utf8');
          if (seenSlugs.has(entry.name)) {
            throw new Error(`Duplicate content slug "${entry.name}" in ${dir}`);
          }
          seenSlugs.add(entry.name);
          results.push({ slug: entry.name, raw });
          break;
        } catch (err) {
          if ((err as NodeJS.ErrnoException)?.code !== 'ENOENT') throw err;
        }
      }
    } else if (/\.(mdx|md)$/.test(entry.name)) {
      const slug = entry.name.replace(/\.(mdx|md)$/, '');
      if (seenSlugs.has(slug)) {
        throw new Error(`Duplicate content slug "${slug}" in ${dir}`);
      }
      seenSlugs.add(slug);
      const raw = await fs.readFile(path.join(dir, entry.name), 'utf8');
      results.push({ slug, raw });
    }
  }

  return results;
}

async function readCollection<TMeta extends { date: Date; draft: boolean }>(
  dir: string,
  schema: z.ZodType<TMeta>,
): Promise<Array<{ slug: string; meta: TMeta; content: string }>> {
  const entries = await readMdxEntries(dir);
  const items: Array<{ slug: string; meta: TMeta; content: string }> = [];

  for (const { slug, raw } of entries) {
    try {
      const { data, content } = matter(raw);
      const meta = schema.parse(data);
      if (meta.draft) continue;
      items.push({ slug, meta, content });
    } catch (err) {
      throw new Error(`Failed to parse "${slug}" in ${dir}: ${(err as Error).message}`);
    }
  }

  return items.sort((a, b) => b.meta.date.valueOf() - a.meta.date.valueOf());
}

/** Returns published posts sorted newest-first (cached per build/request). */
export const getPublishedPosts = cache(async (): Promise<Post[]> => {
  const items = await readCollection(POSTS_DIR, postSchema);
  return items.map(({ slug, meta, content }) => {
    const wordCount = getWordCount(content);
    return {
      slug,
      meta,
      content,
      wordCount,
      readingTime: getReadingTime(wordCount),
      headings: extractHeadings(content),
    };
  });
});

/** Returns a single published post by slug, or null if not found. */
export async function getPostBySlug(slug: string): Promise<Post | null> {
  const posts = await getPublishedPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}

/** Returns published notes sorted newest-first (cached per build/request). */
export const getPublishedNotes = cache(async (): Promise<Note[]> => {
  return readCollection(NOTES_DIR, noteSchema);
});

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
