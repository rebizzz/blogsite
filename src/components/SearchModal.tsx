'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getBasePath, withBase } from '@/utils/url';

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
  ) => Promise<{
    results: Array<{
      data: () => Promise<{ url: string; meta?: { title?: string }; excerpt?: string }>;
    }>;
  } | null>;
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

export function SearchModal() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const pagefindPromiseRef = useRef<Promise<PagefindModule | null> | null>(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [state, setState] = useState<SearchState>({ status: 'idle' });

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
  }, [query, loadPagefind]);

  const activeItems =
    state.status === 'idle' ? QUICK_LINKS : state.status === 'results' ? state.items : [];

  useEffect(() => {
    if (activeIndex < 0) return;
    const option = listRef.current?.querySelector<HTMLElement>(`#search-opt-${activeIndex}`);
    option?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const navigateTo = (url: string) => {
    closeSearch();
    router.push(url);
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
        <span className="search-prompt" aria-hidden="true">$</span>
        <input
          ref={inputRef}
          type="search"
          id="search-input"
          role="combobox"
          placeholder="Search posts and notes..."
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

      <ul ref={listRef} className="search-results" id="search-results" role="listbox">
        {activeItems.map((item, idx) => (
          <li
            key={item.url}
            id={`search-opt-${idx}`}
            role="option"
            aria-selected={idx === activeIndex}
          >
            <a
              href={withBase(item.url)}
              className={idx === activeIndex ? 'is-active' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(item.url);
              }}
            >
              <strong>{item.title}</strong>
              {state.status === 'idle' ? (
                <span>{item.excerpt}</span>
              ) : (
                <Excerpt html={item.excerpt} />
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
          <kbd>↵</kbd> open
        </span>
        <span>
          <kbd>esc</kbd> close
        </span>
      </div>
    </dialog>
  );
}
