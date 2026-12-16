'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getBasePath } from '@/utils/url';

interface SearchResultItem {
  readonly url: string;
  readonly title: string;
  readonly excerpt: string;
}

type SearchState =
  | { readonly status: 'idle' }
  | { readonly status: 'empty' }
  | { readonly status: 'error' }
  | { readonly status: 'results'; readonly items: readonly SearchResultItem[] };

interface PagefindModule {
  init: () => Promise<void>;
  debouncedSearch: (
    query: string,
    options: Record<string, unknown>,
    delayMs: number,
  ) => Promise<{ results: Array<{ data: () => Promise<{ url: string; meta?: { title?: string }; excerpt?: string }> }> } | null>;
}

const BASE = getBasePath();

const QUICK_LINKS: readonly SearchResultItem[] = [
  { url: '/', title: 'Home', excerpt: 'Recent posts and overview' },
  { url: '/posts/', title: 'Posts', excerpt: 'All published essays' },
  { url: '/notes/', title: 'Notes', excerpt: 'Short-form TILs and quick thoughts' },
  { url: '/archive/', title: 'Archive', excerpt: 'All posts grouped by year' },
  { url: '/tags/', title: 'Tags', excerpt: 'Browse posts by topic' },
  { url: '/about/', title: 'About', excerpt: 'About this site and links' },
  { url: '/now/', title: 'Now', excerpt: 'Current focus' },
  { url: '/colophon/', title: 'Colophon', excerpt: 'How this site is built' },
];

function toRouterPath(url: string): string {
  if (BASE && url.startsWith(BASE)) {
    return url.slice(BASE.length) || '/';
  }
  return url;
}

export function SearchModal() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pagefindRef = useRef<PagefindModule | null>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [state, setState] = useState<SearchState>({ status: 'idle' });

  const loadPagefind = useCallback(async (): Promise<PagefindModule | null> => {
    if (pagefindRef.current) return pagefindRef.current;
    try {
      const pfUrl = `${BASE}/pagefind/pagefind.js`;
      const mod = (await import(/* webpackIgnore: true */ pfUrl)) as PagefindModule;
      await mod.init();
      pagefindRef.current = mod;
      return mod;
    } catch {
      setState({ status: 'error' });
      return null;
    }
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
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable) return;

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

    let cancelled = false;
    void (async () => {
      const pf = await loadPagefind();
      if (!pf || cancelled) return;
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
          url: toRouterPath(item.url),
          title: item.meta?.title || item.url,
          excerpt: item.excerpt || '',
        })),
      });
      setActiveIndex(-1);
    })();

    return () => {
      cancelled = true;
    };
  }, [query, loadPagefind]);

  const navigateTo = (url: string) => {
    closeSearch();
    router.push(url);
  };

  const activeItems = state.status === 'idle' ? QUICK_LINKS : state.status === 'results' ? state.items : [];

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
      navigateTo(activeItems[activeIndex].url);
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
        <input
          ref={inputRef}
          type="search"
          id="search-input"
          placeholder="Search posts and notes..."
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls="search-results"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
        />
        <button className="search-close" type="button" aria-label="Close" onClick={closeSearch}>
          Esc
        </button>
      </div>
      <ul ref={listRef} className="search-results" id="search-results" role="listbox">
        {state.status === 'idle' &&
          QUICK_LINKS.map((item, idx) => (
            <li key={item.url} role="option" aria-selected={idx === activeIndex}>
              <a
                href={item.url}
                className={idx === activeIndex ? 'is-active' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(item.url);
                }}
              >
                <strong>{item.title}</strong>
                <span>{item.excerpt}</span>
              </a>
            </li>
          ))}
        {state.status === 'error' && (
          <li className="search-empty">
            Run <code>bun run build</code> to generate the search index.
          </li>
        )}
        {state.status === 'empty' && <li className="search-empty">No results found.</li>}
        {state.status === 'results' &&
          state.items.map((item, idx) => (
            <li key={item.url} role="option" aria-selected={idx === activeIndex}>
              <a
                href={item.url}
                className={idx === activeIndex ? 'is-active' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(item.url);
                }}
              >
                <strong>{item.title}</strong>
                <span dangerouslySetInnerHTML={{ __html: item.excerpt }} />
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
          <kbd>↵</kbd> open
        </span>
        <span>
          <kbd>esc</kbd> close
        </span>
      </div>
    </dialog>
  );
}
