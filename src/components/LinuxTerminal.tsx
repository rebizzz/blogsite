'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import '@xterm/xterm/css/xterm.css';
import { siteConfig } from '@/config/site';
import {
  createBlogCommands,
  type TerminalNoteEntry,
  type TerminalPostEntry,
  type TerminalTagEntry,
  type VmTelemetry,
} from '@/lib/terminalCommands';
import { withBase } from '@/utils/url';

export type { TerminalNoteEntry, TerminalPostEntry, TerminalTagEntry };

interface LinuxTerminalProps {
  readonly posts: readonly TerminalPostEntry[];
  readonly notes: readonly TerminalNoteEntry[];
  readonly tags: readonly TerminalTagEntry[];
}

type VmStatus = 'booting' | 'ready' | 'exited' | 'error';

const QUICK_COMMANDS = [
  'neofetch',
  'fortune | cowsay',
  'matrix',
  'coffee',
  'stats',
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
        background: '#141312',
        foreground: '#cecdc3',
        cursor: '#4385be',
        cursorAccent: '#141312',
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
        brightBlue: '#66a0c8',
        brightCyan: '#5abdac',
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
        brightBlue: '#205ea6',
        brightCyan: '#24837b',
        brightWhite: '#fffcf0',
      };
}

function buildMotd(postCount: number, noteCount: number, tagCount: number): string {
  return [
    ``,
    `  \x1b[1;36m${siteConfig.title}\x1b[0m \x1b[90m::\x1b[0m \x1b[34mLinux 7.x (unkernel wasm)\x1b[0m`,
    `  \x1b[90m────────────────────────────────────────────────────\x1b[0m`,
    `  \x1b[90mposts:\x1b[0m ${postCount}   \x1b[90mnotes:\x1b[0m ${noteCount}   \x1b[90mtags:\x1b[0m ${tagCount}   \x1b[90mmount:\x1b[0m /mnt/blog`,
    ``,
    `  \x1b[32m▸\x1b[0m \x1b[1mposts\x1b[0m, \x1b[1mnotes\x1b[0m, \x1b[1mtags\x1b[0m, \x1b[1msearch\x1b[0m, \x1b[1mrandom\x1b[0m`,
    `  \x1b[32m▸\x1b[0m \x1b[1mneofetch\x1b[0m, \x1b[1mfortune | cowsay\x1b[0m, \x1b[1mmatrix\x1b[0m, \x1b[1mcoffee\x1b[0m, \x1b[1mstats\x1b[0m`,
    `  \x1b[32m▸\x1b[0m \x1b[1mopen <slug>\x1b[0m, \x1b[1mtheme <auto|light|dark>\x1b[0m, \x1b[1mhelp\x1b[0m`,
    ``,
  ].join('\n');
}

function buildPlainMotd(postCount: number, noteCount: number, tagCount: number): string {
  return [
    `${siteConfig.title} - Linux 7.x (unkernel wasm)`,
    `posts: ${postCount} | notes: ${noteCount} | tags: ${tagCount} | mount: /mnt/blog`,
    `commands: posts, notes, tags, open, random, search, stats, theme, neofetch, cowsay, fortune, banner, coffee, matrix, ping, help`,
  ].join('\n');
}

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function LinuxTerminal({ posts, notes, tags }: LinuxTerminalProps) {
  const router = useRouter();
  const shellRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const vmRef = useRef<{
    write: (data: string) => void;
    stop: () => Promise<unknown>;
  } | null>(null);
  const termRef = useRef<{
    clear: () => void;
    focus: () => void;
    blur: () => void;
    buffer: {
      active: {
        length: number;
        getLine: (y: number) => { translateToString: (trimRight?: boolean) => string } | undefined;
      };
    };
  } | null>(null);

  const [status, setStatus] = useState<VmStatus>('booting');
  const [bootId, setBootId] = useState(0);
  const [copyLabel, setCopyLabel] = useState<'copy' | 'copied!' | 'failed'>('copy');

  const sendCommand = useCallback((cmd: string) => {
    vmRef.current?.write(`${cmd}\n`);
    termRef.current?.focus();
  }, []);

  const copyLogs = useCallback(async () => {
    const buf = termRef.current?.buffer.active;
    if (!buf) return;
    const lines: string[] = [];
    for (let i = 0; i < buf.length; i++) {
      lines.push(buf.getLine(i)?.translateToString(true) ?? '');
    }
    while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopyLabel('copied!');
    } catch {
      setCopyLabel('failed');
    }
    window.setTimeout(() => setCopyLabel('copy'), 1500);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let unsubOutput: (() => void) | undefined;
    let ro: ResizeObserver | undefined;
    let mo: MutationObserver | undefined;
    let removeMediaListeners: (() => void) | undefined;

    setStatus('booting');

    void (async () => {
      try {
        const [{ Terminal }, { FitAddon }, { createKernel }] = await Promise.all([
          import('@xterm/xterm'),
          import('@xterm/addon-fit'),
          import('unkernel/web'),
        ]);
        if (disposed) return;

        const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const fitAddon = new FitAddon();
        const term = new Terminal({
          cursorBlink: !reducedMotionQuery.matches,
          fontSize: window.innerWidth < 640 ? 12 : 14,
          lineHeight: 1.4,
          minimumContrastRatio: 4.5,
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
          theme: getXtermTheme(isDarkActive()),
          convertEol: true,
        });
        term.loadAddon(fitAddon);
        term.open(container);
        fitAddon.fit();
        termRef.current = term;

        term.attachCustomKeyEventHandler((e) => {
          if (e.type !== 'keydown') return true;
          if (e.shiftKey && e.key === 'Escape') {
            term.blur();
            shellRef.current?.focus();
            return false;
          }
          if (e.metaKey && e.key.toLowerCase() === 'k') {
            window.dispatchEvent(new CustomEvent('open-search'));
            return false;
          }
          if ((e.ctrlKey && e.key.toLowerCase() === 'c' && term.hasSelection()) || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'c')) {
            const sel = term.getSelection();
            if (sel) {
              void navigator.clipboard.writeText(sel);
              return false;
            }
          }
          return true;
        });

        const syncTheme = () => {
          term.options.theme = getXtermTheme(isDarkActive());
        };
        const syncMotion = () => {
          term.options.cursorBlink = !reducedMotionQuery.matches;
        };
        mo = new MutationObserver(syncTheme);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');
        darkMedia.addEventListener('change', syncTheme);
        reducedMotionQuery.addEventListener('change', syncMotion);
        removeMediaListeners = () => {
          darkMedia.removeEventListener('change', syncTheme);
          reducedMotionQuery.removeEventListener('change', syncMotion);
        };

        const motdText = buildMotd(posts.length, notes.length, tags.length);
        const plainMotd = buildPlainMotd(posts.length, notes.length, tags.length);

        const postTree: Record<string, string> = {};
        for (const p of posts) {
          postTree[`${p.slug}.mdx`] = `# ${p.title}\nDate: ${p.date}\nTags: ${p.tags.join(', ')}\n\n${p.content}`;
        }
        const noteTree: Record<string, string> = {};
        for (const n of notes) {
          noteTree[`${n.slug}.md`] = `# ${n.title}\nDate: ${n.date}\n\n${n.content}`;
        }

        let telemetryGetter: () => VmTelemetry | null = () => null;
        const commands = createBlogCommands({
          posts,
          notes,
          tags,
          motdText,
          navigate: (path) => router.push(path),
          getVmTelemetry: () => telemetryGetter(),
        });

        const vm = await createKernel({
          kernel: withBase('/unkernel/unkernel.wasm'),
          mounts: {
            '/mnt/blog': {
              'README.md': `${siteConfig.title}\n${siteConfig.description}\n`,
              etc: { motd: `${plainMotd}\n` },
              posts: postTree,
              notes: noteTree,
            },
          },
          commands,
        });

        if (disposed) {
          await vm.stop();
          return;
        }

        vmRef.current = vm;
        telemetryGetter = () => {
          const s = vm.stats();
          return {
            uptimeMs: s.uptimeMs,
            compileMs: s.compileMs,
            memoryMiB: vm.memoryMiB,
            jitBlocks: s.jit?.compiled ?? 0,
          };
        };

        const decoder = new TextDecoder();
        unsubOutput = vm.onOutput((bytes) => {
          term.write(decoder.decode(bytes, { stream: true }));
        });

        term.onData((data) => {
          vm.write(data);
        });

        ro = new ResizeObserver(() => {
          const nextSize = window.innerWidth < 640 ? 12 : 14;
          if (term.options.fontSize !== nextSize) term.options.fontSize = nextSize;
          fitAddon.fit();
          vm.resize(term.cols, term.rows);
          term.scrollToBottom();
        });
        ro.observe(container);
        vm.resize(term.cols, term.rows);

        // Wait until unkernel finishes setting up mounts (/mnt/blog) & host commands
        await vm.exec('/bin/true').catch(() => {});
        if (disposed) return;

        const b64 = toBase64Utf8(`${plainMotd}\n`);
        vm.write(`printf '%s' '${b64}' | base64 -d > /etc/motd 2>/dev/null; clear; motd\n`);
        setStatus('ready');
        if (bootId > 0) term.focus();

        void vm.exited.then(() => {
          if (!disposed) setStatus('exited');
        });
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
      removeMediaListeners?.();
      const vm = vmRef.current;
      vmRef.current = null;
      if (vm) void vm.stop();
      const t = termRef.current as { dispose?: () => void } | null;
      t?.dispose?.();
      termRef.current = null;
    };
  }, [bootId, notes, posts, router, tags]);

  return (
    <div
      ref={shellRef}
      tabIndex={-1}
      role="region"
      aria-label="Interactive Linux terminal"
      aria-busy={status === 'booting'}
      className="terminal-shell"
    >
      <div className="terminal-bar">
        <span className="terminal-title">
          <span className={`terminal-dot is-${status}`} aria-hidden="true" />
          <strong>
            {siteConfig.author}@{siteConfig.title.toLowerCase().replace(/\s+/g, '-')}:~
          </strong>
          <span className="terminal-badge">linux 7.x · {status}</span>
        </span>
        <div className="terminal-actions">
          <button
            type="button"
            className={`terminal-action${copyLabel === 'copied!' ? ' is-copied' : ''}`}
            aria-label="Copy terminal output"
            onClick={() => void copyLogs()}
            disabled={status !== 'ready'}
          >
            [{copyLabel}]
          </button>
          <button
            type="button"
            className="terminal-action"
            aria-label="Clear terminal"
            onClick={() => {
              termRef.current?.clear();
              vmRef.current?.write('\x0c');
              termRef.current?.focus();
            }}
            disabled={status !== 'ready'}
          >
            [clear]
          </button>
          <button
            type="button"
            className="terminal-action"
            aria-label="Reboot Linux VM"
            onClick={() => setBootId((n) => n + 1)}
          >
            [reboot]
          </button>
        </div>
      </div>

      <div
        className="terminal-viewport-wrap"
        onClick={() => {
          if (status === 'ready' && !window.getSelection()?.toString()) {
            termRef.current?.focus();
          }
        }}
      >
        <div ref={containerRef} className="terminal-body" />

        {status === 'booting' && (
          <div className="terminal-overlay" aria-hidden="true">
            <span>booting linux 7.x wasm…</span>
          </div>
        )}

        {(status === 'exited' || status === 'error') && (
          <div className="terminal-overlay">
            <span>
              {status === 'error' ? 'kernel failed to initialize.' : 'kernel halted.'}
            </span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setBootId((n) => n + 1)}
            >
              Reboot kernel
            </button>
          </div>
        )}
      </div>

      <div className="terminal-chips" aria-label="Quick commands">
        <span className="terminal-chips-label" aria-hidden="true">
          quick:
        </span>
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            type="button"
            className="terminal-chip"
            aria-label={`Run command: ${cmd}`}
            disabled={status !== 'ready'}
            onClick={() => sendCommand(cmd)}
          >
            $ {cmd}
          </button>
        ))}
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {`Terminal ${status}. ${copyLabel === 'copied!' ? 'Copied output to clipboard.' : ''}`}
      </span>
    </div>
  );
}
