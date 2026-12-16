'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { COFFEE_ASCII, pickFortune } from '@/lib/easterEggs';
import { getBasePath, withBase } from '@/utils/url';

interface TagCount {
  readonly tag: string;
  readonly count: number;
}

interface SearchResultItem {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly excerpt: string;
  readonly hidden?: boolean;
  readonly keepOpen?: boolean;
  readonly action?: () => void;
}

type SearchState =
  | { readonly status: 'idle' }
  | { readonly status: 'tags'; readonly items: readonly SearchResultItem[] }
  | { readonly status: 'commands'; readonly items: readonly SearchResultItem[] }
  | { readonly status: 'empty' }
  | { readonly status: 'error' }
  | { readonly status: 'results'; readonly items: readonly SearchResultItem[] };

interface PagefindModule {
  init: () => Promise<void>;
  debouncedSearch: (
    query: string,
    options: Record<string, unknown>,
    delayMs: number,
  ) => Promise<{
    results: Array<{
      data: () => Promise<{ url: string; meta?: { title?: string }; excerpt?: string }>;
    }>;
  } | null>;
}

const BASE = getBasePath();

const QUICK_LINKS: readonly SearchResultItem[] = [
  { id: 'ql-home', url: '/', title: 'Home', excerpt: 'Recent posts and overview' },
  { id: 'ql-posts', url: '/posts/', title: 'Posts', excerpt: 'All published essays' },
  { id: 'ql-notes', url: '/notes/', title: 'Notes', excerpt: 'Short-form TILs and quick thoughts' },
  { id: 'ql-archive', url: '/archive/', title: 'Archive', excerpt: 'All posts grouped by year' },
  { id: 'ql-tags', url: '/tags/', title: 'Tags', excerpt: 'Browse posts by topic' },
  { id: 'ql-terminal', url: '/terminal/', title: 'Terminal', excerpt: 'Boot Linux 7.x WASM shell in browser' },
  { id: 'ql-about', url: '/about/', title: 'About', excerpt: 'About this site and links' },
  { id: 'ql-now', url: '/now/', title: 'Now', excerpt: 'Current focus' },
  { id: 'ql-colophon', url: '/colophon/', title: 'Colophon', excerpt: 'How this site is built' },
];

function toRouterPath(url: string): string {
  if (BASE && url.startsWith(BASE)) {
    return url.slice(BASE.length) || '/';
  }
  return url;
}

function isPagefindModule(mod: unknown): mod is PagefindModule {
  return (
    mod !== null &&
    typeof mod === 'object' &&
    typeof (mod as PagefindModule).init === 'function' &&
    typeof (mod as PagefindModule).debouncedSearch === 'function'
  );
}

/** Safely renders Pagefind excerpts preserving only `<mark>` highlights. */
function Excerpt({ html }: { readonly html: string }) {
  const parts = html.split(/(<mark>.*?<\/mark>)/gi);
  return (
    <span>
      {parts.map((part, i) => {
        const match = /^<mark>(.*)<\/mark>$/i.exec(part);
        if (match) {
          return <mark key={i}>{match[1].replace(/<[^>]*>/g, '')}</mark>;
        }
        return <Fragment key={i}>{part.replace(/<[^>]*>/g, '')}</Fragment>;
      })}
    </span>
  );
}

export function SearchModal({
  tags = [],
  postSlugs = [],
}: {
  readonly tags?: readonly TagCount[];
  readonly postSlugs?: readonly string[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pagefindPromiseRef = useRef<Promise<PagefindModule | null> | null>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [state, setState] = useState<SearchState>({ status: 'idle' });
  const [cmdOutput, setCmdOutput] = useState<string | null>(null);

  const commands = useMemo<readonly SearchResultItem[]>(() => {
    const setTheme = (mode: 'system' | 'light' | 'dark') => {
      window.dispatchEvent(new CustomEvent('set-theme', { detail: mode }));
    };
    return [
      {
        id: 'cmd-theme-auto',
        url: '#theme-auto',
        title: ':theme auto',
        excerpt: 'Follow OS light/dark preference',
        action: () => setTheme('system'),
      },
      {
        id: 'cmd-theme-light',
        url: '#theme-light',
        title: ':theme light',
        excerpt: 'Switch to Flexoki paper light mode',
        action: () => setTheme('light'),
      },
      {
        id: 'cmd-theme-dark',
        url: '#theme-dark',
        title: ':theme dark',
        excerpt: 'Switch to Flexoki ink dark mode',
        action: () => setTheme('dark'),
      },
      {
        id: 'cmd-shortcuts',
        url: '#shortcuts',
        title: ':shortcuts',
        excerpt: 'Open keyboard shortcuts cheatsheet (?)',
        action: () => window.dispatchEvent(new CustomEvent('open-shortcuts')),
      },
      {
        id: 'cmd-top',
        url: '#top',
        title: ':top',
        excerpt: 'Scroll to top of page (gg)',
        action: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
      },
      { id: 'cmd-rss', url: '/rss.xml', title: ':rss', excerpt: 'Open RSS 2.0 feed' },
      { id: 'cmd-feed', url: '/feed.json', title: ':feed', excerpt: 'Open JSON Feed 1.1' },
      {
        id: 'cmd-random',
        url: '#random',
        title: ':random',
        excerpt: 'Jump to a random post',
        hidden: true,
        action: () => {
          if (postSlugs.length === 0) return;
          const pick = postSlugs[Math.floor(Math.random() * postSlugs.length)];
          router.push(`/posts/${pick}/`);
        },
      },
      {
        id: 'cmd-crt',
        url: '#crt',
        title: ':crt',
        excerpt: 'Toggle phosphor CRT scanline mode (:matrix)',
        hidden: true,
        action: () => window.dispatchEvent(new CustomEvent('toggle-crt')),
      },
      {
        id: 'cmd-fortune',
        url: '#fortune',
        title: ':fortune',
        excerpt: 'Roll a Unix/Linux fortune',
        hidden: true,
        keepOpen: true,
        action: () => setCmdOutput(pickFortune()),
      },
      {
        id: 'cmd-coffee',
        url: '#coffee',
        title: ':coffee',
        excerpt: 'Brew local espresso (HTTP 418)',
        hidden: true,
        keepOpen: true,
        action: () => setCmdOutput(COFFEE_ASCII),
      },
    ];
  }, [postSlugs, router]);

  const loadPagefind = useCallback((): Promise<PagefindModule | null> => {
    if (pagefindPromiseRef.current) return pagefindPromiseRef.current;

    const promise = (async () => {
      try {
        const pfUrl = `${BASE}/pagefind/pagefind.js`;
        const mod: unknown = await import(/* webpackIgnore: true */ pfUrl);
        if (!isPagefindModule(mod)) throw new Error('Invalid Pagefind module');
        await mod.init();
        return mod;
      } catch {
        pagefindPromiseRef.current = null;
        return null;
      }
    })();

    pagefindPromiseRef.current = promise;
    return promise;
  }, []);

  const openSearch = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    inputRef.current?.focus();
    void loadPagefind();
  }, [loadPagefind]);

  const closeSearch = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  useEffect(() => {
    const onOpen = () => openSearch();
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (document.querySelector('dialog[open]')) return;

      const isShortcut =
        (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k');
      if (isShortcut) {
        e.preventDefault();
        openSearch();
      }
    };

    window.addEventListener('open-search', onOpen);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('open-search', onOpen);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openSearch]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setState({ status: 'idle' });
      setActiveIndex(-1);
      return;
    }

    if (trimmed.startsWith('#')) {
      const term = trimmed.slice(1).toLowerCase();
      const matched = tags
        .filter((t) => t.tag.toLowerCase().includes(term))
        .map((t) => ({
          id: `tag-${t.tag}`,
          url: `/tags/${encodeURIComponent(t.tag)}/`,
          title: `#${t.tag}`,
          excerpt: `${t.count} ${t.count === 1 ? 'post' : 'posts'}`,
        }));
      setState(matched.length > 0 ? { status: 'tags', items: matched } : { status: 'empty' });
      setActiveIndex(matched.length > 0 ? 0 : -1);
      return;
    }

    if (trimmed.startsWith(':') || trimmed.startsWith('>')) {
      const term = trimmed.slice(1).trim().toLowerCase();
      const matched = commands.filter((c) => {
        if (!term) return !c.hidden;
        return c.title.toLowerCase().includes(term) || c.excerpt.toLowerCase().includes(term);
      });
      setState(matched.length > 0 ? { status: 'commands', items: matched } : { status: 'empty' });
      setActiveIndex(matched.length > 0 ? 0 : -1);
      return;
    }
    setCmdOutput(null);

    let cancelled = false;
    void (async () => {
      try {
        const pf = await loadPagefind();
        if (cancelled) return;
        if (!pf) {
          setState({ status: 'error' });
          return;
        }
        const res = await pf.debouncedSearch(trimmed, {}, 120);
        if (!res || cancelled) return;
        if (res.results.length === 0) {
          setState({ status: 'empty' });
          setActiveIndex(-1);
          return;
        }
        const rawItems = await Promise.all(res.results.slice(0, 8).map((r) => r.data()));
        if (cancelled) return;
        setState({
          status: 'results',
          items: rawItems.map((item) => ({
            id: item.url,
            url: toRouterPath(item.url),
            title: item.meta?.title || item.url,
            excerpt: item.excerpt || '',
          })),
        });
        setActiveIndex(-1);
      } catch {
        if (!cancelled) setState({ status: 'error' });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [query, tags, commands, loadPagefind]);

  const activeItems: readonly SearchResultItem[] =
    state.status === 'idle'
      ? QUICK_LINKS
      : state.status === 'results' || state.status === 'tags' || state.status === 'commands'
        ? state.items
        : [];

  useEffect(() => {
    if (activeIndex < 0) return;
    const option = listRef.current?.querySelector<HTMLElement>(`#search-opt-${activeIndex}`);
    option?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const selectItem = (item: SearchResultItem) => {
    if (item.action) {
      if (!item.keepOpen) closeSearch();
      item.action();
      return;
    }
    closeSearch();
    if (item.url.endsWith('.xml') || item.url.endsWith('.json')) {
      window.location.assign(withBase(item.url));
      return;
    }
    router.push(item.url);
    window.requestAnimationFrame(() => {
      document.getElementById('main-content')?.focus({ preventScroll: true });
    });
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (activeItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % activeItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + activeItems.length) % activeItems.length);
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      selectItem(activeItems[activeIndex]);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="search-modal"
      id="site-search"
      aria-label="Search posts"
      onClick={(e) => {
        if (e.target === dialogRef.current) closeSearch();
      }}
    >
      <div className="search-box">
        <span className="search-prompt" aria-hidden="true">
          $
        </span>
        <input
          ref={inputRef}
          type="search"
          id="search-input"
          role="combobox"
          placeholder="Search posts, #tags, or :commands..."
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={activeItems.length > 0}
          aria-activedescendant={activeIndex >= 0 ? `search-opt-${activeIndex}` : undefined}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
        />
        <button className="search-close" type="button" aria-label="Close" onClick={closeSearch}>
          Esc
        </button>
      </div>

      {state.status === 'error' && (
        <p className="search-empty" role="status" aria-live="polite">
          Run <code>bun run build</code> to generate the search index.
        </p>
      )}
      {state.status === 'empty' && (
        <p className="search-empty" role="status" aria-live="polite">
          No results found.
        </p>
      )}

      {cmdOutput && (
        <pre className="search-command-output" role="status" aria-live="polite">
          {cmdOutput}
        </pre>
      )}

      <ul ref={listRef} className="search-results" id="search-results" role="listbox">
        {activeItems.map((item, idx) => (
          <li
            key={item.id}
            id={`search-opt-${idx}`}
            role="option"
            aria-selected={idx === activeIndex}
            onMouseEnter={() => setActiveIndex(idx)}
          >
            <a
              href={item.action ? '#' : withBase(item.url)}
              className={idx === activeIndex ? 'is-active' : undefined}
              onClick={(e) => {
                e.preventDefault();
                selectItem(item);
              }}
            >
              <strong>{item.title}</strong>
              {state.status === 'results' ? (
                <Excerpt html={item.excerpt} />
              ) : (
                <span>{item.excerpt}</span>
              )}
            </a>
          </li>
        ))}
      </ul>

      <div className="search-footer" aria-hidden="true">
        <span>
          <kbd>↑</kbd>
          <kbd>↓</kbd> navigate
        </span>
        <span>
          <kbd>#</kbd> tags
        </span>
        <span>
          <kbd>:</kbd> commands
        </span>
        <span>
          <kbd>↵</kbd> open
        </span>
      </div>
    </dialog>
  );
}
