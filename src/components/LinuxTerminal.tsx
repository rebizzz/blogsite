'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import '@xterm/xterm/css/xterm.css';
import { siteConfig } from '@/config/site';
import { withBase } from '@/utils/url';

export interface TerminalPostEntry {
  readonly slug: string;
  readonly title: string;
  readonly date: string;
  readonly wordCount: number;
  readonly readingTime: number;
  readonly tags: readonly string[];
  readonly content: string;
}

export interface TerminalNoteEntry {
  readonly slug: string;
  readonly title: string;
  readonly date: string;
  readonly tags: readonly string[];
  readonly content: string;
}

export interface TerminalTagEntry {
  readonly tag: string;
  readonly count: number;
}

interface LinuxTerminalProps {
  readonly posts: readonly TerminalPostEntry[];
  readonly notes: readonly TerminalNoteEntry[];
  readonly tags: readonly TerminalTagEntry[];
}

type VmStatus = 'booting' | 'ready' | 'exited' | 'error';

const QUICK_COMMANDS = [
  'neofetch',
  'posts',
  'cat /etc/motd',
  'ls -la /mnt/blog',
  'uname -a',
  'help',
] as const;

function isDarkActive(): boolean {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'dark') return true;
  if (explicit === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getXtermTheme(dark: boolean) {
  return dark
    ? {
        background: '#100f0f',
        foreground: '#cecdc3',
        cursor: '#4385be',
        cursorAccent: '#100f0f',
        selectionBackground: 'rgba(67, 133, 190, 0.35)',
        black: '#100f0f',
        red: '#d14d41',
        green: '#879a39',
        yellow: '#d0a215',
        blue: '#4385be',
        magenta: '#8b7ec8',
        cyan: '#3aa99f',
        white: '#cecdc3',
        brightBlack: '#878580',
        brightWhite: '#fffcf0',
      }
    : {
        background: '#fffcf0',
        foreground: '#100f0f',
        cursor: '#205ea6',
        cursorAccent: '#fffcf0',
        selectionBackground: 'rgba(32, 94, 166, 0.22)',
        black: '#100f0f',
        red: '#af3029',
        green: '#66800b',
        yellow: '#ad8301',
        blue: '#205ea6',
        magenta: '#5e409d',
        cyan: '#24837b',
        white: '#f2f0e5',
        brightBlack: '#65645f',
        brightWhite: '#fffcf0',
      };
}

function buildMotd(postCount: number, noteCount: number, tagCount: number): string {
  return [
    `Welcome to ${siteConfig.title} — Linux 7.x (unkernel wasm)`,
    `─────────────────────────────────────────────────────────`,
    `  posts: ${postCount}  |  notes: ${noteCount}  |  tags: ${tagCount}  |  mount: /mnt/blog`,
    ``,
    `  Blog commands:  posts, notes, tags, open <slug>,`,
    `                  theme <auto|light|dark>, neofetch, help`,
    `  Linux tools:    ls, cat, grep, vi, uname -a, /proc`,
    ``,
  ].join('\n');
}

export function LinuxTerminal({ posts, notes, tags }: LinuxTerminalProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const vmRef = useRef<{
    write: (data: string) => void;
    stop: () => Promise<unknown>;
  } | null>(null);
  const termRef = useRef<{ clear: () => void; focus: () => void } | null>(null);

  const [status, setStatus] = useState<VmStatus>('booting');
  const [bootId, setBootId] = useState(0);

  const sendCommand = useCallback((cmd: string) => {
    vmRef.current?.write(`${cmd}\n`);
    termRef.current?.focus();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let unsubOutput: (() => void) | undefined;
    let ro: ResizeObserver | undefined;
    let mo: MutationObserver | undefined;

    setStatus('booting');

    void (async () => {
      try {
        const [{ Terminal }, { FitAddon }, { createKernel }] = await Promise.all([
          import('@xterm/xterm'),
          import('@xterm/addon-fit'),
          import('unkernel/web'),
        ]);
        if (disposed) return;

        const fitAddon = new FitAddon();
        const term = new Terminal({
          cursorBlink: true,
          fontSize: 13.5,
          lineHeight: 1.35,
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
          theme: getXtermTheme(isDarkActive()),
          convertEol: true,
        });
        term.loadAddon(fitAddon);
        term.open(container);
        fitAddon.fit();
        termRef.current = term;

        const syncTheme = () => {
          term.options.theme = getXtermTheme(isDarkActive());
        };
        mo = new MutationObserver(syncTheme);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        media.addEventListener('change', syncTheme);

        const motdText = buildMotd(posts.length, notes.length, tags.length);
        const totalWords = posts.reduce((acc, p) => acc + p.wordCount, 0);

        const postTree: Record<string, string> = {};
        for (const p of posts) {
          postTree[`${p.slug}.mdx`] = `# ${p.title}\nDate: ${p.date}\nTags: ${p.tags.join(', ')}\n\n${p.content}`;
        }
        const noteTree: Record<string, string> = {};
        for (const n of notes) {
          noteTree[`${n.slug}.md`] = `# ${n.title}\nDate: ${n.date}\n\n${n.content}`;
        }

        term.writeln('\x1b[90mBooting Linux 7.x kernel (unkernel.wasm)...\x1b[0m');

        const vm = await createKernel({
          kernel: withBase('/unkernel/unkernel.wasm'),
          mounts: {
            '/mnt/blog': {
              'README.md': `${siteConfig.title}\n${siteConfig.description}\n`,
              etc: { motd: motdText },
              posts: postTree,
              notes: noteTree,
            },
          },
          commands: {
            motd: () => motdText,
            posts: () =>
              posts
                .map((p) => `${p.date}  ${String(p.readingTime).padStart(2)}m  ${p.slug.padEnd(18)}  ${p.title}`)
                .join('\n') + '\n',
            notes: () =>
              notes.map((n) => `${n.date}  ${n.slug.padEnd(18)}  ${n.title}`).join('\n') + '\n',
            tags: () => tags.map((t) => `#${t.tag.padEnd(14)} (${t.count})`).join('\n') + '\n',
            open: ({ args }) => {
              const slug = args[0];
              if (!slug) return 'usage: open <post-slug>\n';
              const match = posts.find((p) => p.slug === slug);
              if (!match) return `open: post '${slug}' not found\n`;
              router.push(`/posts/${match.slug}/`);
              return `opening /posts/${match.slug}/...\n`;
            },
            theme: ({ args }) => {
              const mode = args[0];
              if (mode !== 'auto' && mode !== 'light' && mode !== 'dark') {
                return 'usage: theme <auto|light|dark>\n';
              }
              const resolved = mode === 'auto' ? 'system' : mode;
              window.dispatchEvent(new CustomEvent('set-theme', { detail: resolved }));
              return `theme set to ${mode}\n`;
            },
            neofetch: () =>
              [
                `\x1b[34m    .--.      \x1b[0m${siteConfig.author}@${siteConfig.title.toLowerCase().replace(/\s+/g, '-')}`,
                `\x1b[34m   |o_o |     \x1b[0m──────────────────────────`,
                `\x1b[34m   |:_/ |     \x1b[0mOS:     Linux 7.x (unkernel wasm)`,
                `\x1b[34m  //   \\ \\    \x1b[0mArch:   aarch64 / wasm32`,
                `\x1b[34m (|     | )   \x1b[0mPosts:  ${posts.length} (${totalWords.toLocaleString()} words)`,
                `\x1b[34m/'\\_   _/\`\\   \x1b[0mNotes:  ${notes.length}`,
                `\x1b[34m\\___)=(___/   \x1b[0mMount:  /mnt/blog`,
                ``,
              ].join('\n'),
            help: () =>
              [
                'Custom blog commands:',
                '  posts                  List all published posts',
                '  notes                  List all short-form notes',
                '  tags                   List tags with post counts',
                '  open <slug>            Navigate browser to a post',
                '  theme <auto|light|dark> Switch site theme',
                '  neofetch               System & blog summary',
                '  motd                   Print /etc/motd',
                '',
                'Files mounted at /mnt/blog (posts/, notes/, README.md).',
                'Standard BusyBox Linux tools (ls, cat, grep, vi, uname -a) work too.',
                '',
              ].join('\n'),
          },
        });

        if (disposed) {
          await vm.stop();
          return;
        }

        vmRef.current = vm;
        const decoder = new TextDecoder();
        unsubOutput = vm.onOutput((bytes) => {
          term.write(decoder.decode(bytes, { stream: true }));
        });

        term.onData((data) => {
          vm.write(data);
        });

        ro = new ResizeObserver(() => {
          fitAddon.fit();
          vm.resize(term.cols, term.rows);
        });
        ro.observe(container);
        vm.resize(term.cols, term.rows);

        setStatus('ready');
        term.focus();

        // Populate /etc/motd inside the guest and print it cleanly
        vm.write('cp /mnt/blog/etc/motd /etc/motd 2>/dev/null; clear; cat /etc/motd\n');

        void vm.exited.then(() => {
          if (!disposed) setStatus('exited');
        });

        return () => {
          media.removeEventListener('change', syncTheme);
        };
      } catch (err) {
        if (!disposed) {
          setStatus('error');
          console.error('[LinuxTerminal]', err);
        }
      }
    })();

    return () => {
      disposed = true;
      unsubOutput?.();
      ro?.disconnect();
      mo?.disconnect();
      const vm = vmRef.current;
      vmRef.current = null;
      if (vm) void vm.stop();
      const t = termRef.current as { dispose?: () => void } | null;
      t?.dispose?.();
      termRef.current = null;
    };
  }, [bootId, notes, posts, router, tags]);

  return (
    <div className="terminal-shell">
      <div className="terminal-bar">
        <span className="terminal-title">
          <span className={`terminal-dot is-${status}`} aria-hidden="true" />
          linux 7.x · unkernel wasm ({status})
        </span>
        <div className="terminal-actions">
          <button
            type="button"
            className="copy-btn"
            onClick={() => termRef.current?.clear()}
            disabled={status !== 'ready'}
          >
            clear
          </button>
          <button
            type="button"
            className="copy-btn"
            onClick={() => setBootId((n) => n + 1)}
          >
            reboot
          </button>
        </div>
      </div>

      <div ref={containerRef} className="terminal-body" />

      <div className="terminal-chips" aria-label="Quick commands">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="terminal-chip"
            disabled={status !== 'ready'}
            onClick={() => sendCommand(cmd)}
          >
            $ {cmd}
          </button>
        ))}
      </div>
    </div>
  );
}
