import type { CommandsOption, HostCommandContext } from 'unkernel/web';
import { siteConfig } from '@/config/site';
import { FORTUNES } from '@/lib/easterEggs';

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

export interface VmTelemetry {
  readonly uptimeMs: number;
  readonly compileMs: number;
  readonly memoryMiB: number;
  readonly jitBlocks: number;
}

interface CommandDeps {
  readonly posts: readonly TerminalPostEntry[];
  readonly notes: readonly TerminalNoteEntry[];
  readonly tags: readonly TerminalTagEntry[];
  readonly motdText: string;
  readonly navigate: (path: string) => void;
  readonly getVmTelemetry: () => VmTelemetry | null;
}

const FONT_3X5: Record<string, readonly [string, string, string, string, string]> = {
  A: [' # ', '# #', '###', '# #', '# #'],
  B: ['## ', '# #', '## ', '# #', '## '],
  C: [' ##', '#  ', '#  ', '#  ', ' ##'],
  D: ['## ', '# #', '# #', '# #', '## '],
  E: ['###', '#  ', '## ', '#  ', '###'],
  F: ['###', '#  ', '## ', '#  ', '#  '],
  G: [' ##', '#  ', '# #', '# #', ' ##'],
  H: ['# #', '# #', '###', '# #', '# #'],
  I: ['###', ' # ', ' # ', ' # ', '###'],
  J: ['  #', '  #', '  #', '# #', ' # '],
  K: ['# #', '# #', '## ', '# #', '# #'],
  L: ['#  ', '#  ', '#  ', '#  ', '###'],
  M: ['# #', '###', '###', '# #', '# #'],
  N: ['# #', '###', '###', '###', '# #'],
  O: [' # ', '# #', '# #', '# #', ' # '],
  P: ['## ', '# #', '## ', '#  ', '#  '],
  Q: [' # ', '# #', '# #', ' ##', '  #'],
  R: ['## ', '# #', '## ', '# #', '# #'],
  S: [' ##', '#  ', ' # ', '  #', '## '],
  T: ['###', ' # ', ' # ', ' # ', ' # '],
  U: ['# #', '# #', '# #', '# #', '###'],
  V: ['# #', '# #', '# #', '# #', ' # '],
  W: ['# #', '# #', '###', '###', '# #'],
  X: ['# #', '# #', ' # ', '# #', '# #'],
  Y: ['# #', '# #', ' # ', ' # ', ' # '],
  Z: ['###', '  #', ' # ', '#  ', '###'],
  '0': [' # ', '# #', '# #', '# #', ' # '],
  '1': [' # ', '## ', ' # ', ' # ', '###'],
  '2': ['## ', '  #', ' # ', '#  ', '###'],
  '3': ['## ', '  #', ' # ', '  #', '## '],
  '4': ['# #', '# #', '###', '  #', '  #'],
  '5': ['###', '#  ', '## ', '  #', '## '],
  '6': [' ##', '#  ', '###', '# #', ' ##'],
  '7': ['###', '  #', ' # ', ' # ', ' # '],
  '8': [' # ', '# #', ' # ', '# #', ' # '],
  '9': [' # ', '# #', '###', '  #', '## '],
  ' ': ['   ', '   ', '   ', '   ', '   '],
  '.': ['   ', '   ', '   ', '   ', ' # '],
  '-': ['   ', '   ', '###', '   ', '   '],
  '_': ['   ', '   ', '   ', '   ', '###'],
  '!': [' # ', ' # ', ' # ', '   ', ' # '],
  '?': ['## ', '  #', ' # ', '   ', ' # '],
};

function wait(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const onAbort = () => {
      window.clearTimeout(t);
      resolve(false);
    };
    const t = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function readPipedStdin(ctx: HostCommandContext): Promise<string> {
  if (ctx.isTTY.stdin) return '';
  const reader = ctx.stdin.getReader();
  const dec = new TextDecoder();
  let out = '';
  try {
    while (out.length < 4096) {
      const { done, value } = await reader.read();
      if (done) break;
      out += dec.decode(value, { stream: true });
    }
    out += dec.decode();
  } finally {
    reader.releaseLock();
  }
  return out.replace(/\x1b\[[0-9;]*m/g, '').trim();
}

function wrapText(text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + 1 + word.length <= maxWidth) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${(ms / 1000).toFixed(1)}s`;
}

function stripMdx(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createBlogCommands({
  posts,
  notes,
  tags,
  motdText,
  navigate,
  getVmTelemetry,
}: CommandDeps): CommandsOption {
  const totalWords = posts.reduce((acc, p) => acc + p.wordCount, 0);

  return {
    motd: () => `${motdText}\n`,

    posts: () =>
      posts
        .map(
          (p) =>
            `${p.date}  ${String(p.readingTime).padStart(2)}m  \x1b[36m${p.slug.padEnd(18)}\x1b[0m  ${p.title}`,
        )
        .join('\n') + '\n',

    notes: () =>
      notes
        .map((n) => `${n.date}  \x1b[35m${n.slug.padEnd(18)}\x1b[0m  ${n.title}`)
        .join('\n') + '\n',

    tags: () => tags.map((t) => `\x1b[34m#${t.tag.padEnd(14)}\x1b[0m (${t.count})`).join('\n') + '\n',

    open: ({ args }) => {
      const slug = args[0];
      if (!slug) return 'usage: open <post-slug | note-slug>\n';
      const post = posts.find((p) => p.slug === slug || p.slug.startsWith(slug));
      if (post) {
        navigate(`/posts/${post.slug}/`);
        return `opening /posts/${post.slug}/...\n`;
      }
      const note = notes.find((n) => n.slug === slug || n.slug.startsWith(slug));
      if (note) {
        navigate(`/notes/#${note.slug}`);
        return `opening /notes/#${note.slug}...\n`;
      }
      return `open: '${slug}' not found\n`;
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
        `\x1b[34m    .--.      \x1b[1m${siteConfig.author}@${siteConfig.title.toLowerCase().replace(/\s+/g, '-')}\x1b[0m`,
        `\x1b[34m   |o_o |     \x1b[90m──────────────────────────\x1b[0m`,
        `\x1b[34m   |:_/ |     \x1b[36mOS:\x1b[0m     Linux 7.x (unkernel wasm)`,
        `\x1b[34m  //   \\ \\    \x1b[36mArch:\x1b[0m   aarch64 / wasm32`,
        `\x1b[34m (|     | )   \x1b[36mPosts:\x1b[0m  ${posts.length} (${totalWords.toLocaleString()} words)`,
        `\x1b[34m/'\\_   _/\`\\   \x1b[36mNotes:\x1b[0m  ${notes.length}`,
        `\x1b[34m\\___)=(___/   \x1b[36mMount:\x1b[0m  /mnt/blog`,
        ``,
      ].join('\n'),

    fortune: () => {
      const quote = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
      return `\x1b[33m${quote}\x1b[0m\n`;
    },

    cowsay: async (ctx) => {
      const piped = await readPipedStdin(ctx);
      const msg = ctx.args.join(' ') || piped || 'moo. (try: fortune | cowsay)';
      const width = Math.max(20, Math.min(44, (ctx.cols || 60) - 8));
      const lines = wrapText(msg, width);
      const innerW = Math.max(...lines.map((l) => l.length));
      const top = ` ${'_'.repeat(innerW + 2)}`;
      const bot = ` ${'-'.repeat(innerW + 2)}`;
      const body = lines.map((l, i) => {
        const pad = l.padEnd(innerW);
        if (lines.length === 1) return `< ${pad} >`;
        if (i === 0) return `/ ${pad} \\`;
        if (i === lines.length - 1) return `\\ ${pad} /`;
        return `| ${pad} |`;
      });
      const cow = [
        `        \\   ^__^`,
        `         \\  (oo)\\_______`,
        `            (__)\\       )\\/\\`,
        `                ||----w |`,
        `                ||     ||`,
      ];
      return `\x1b[36m${[top, ...body, bot].join('\n')}\x1b[0m\n\x1b[33m${cow.join('\n')}\x1b[0m\n`;
    },

    banner: async (ctx) => {
      const piped = await readPipedStdin(ctx);
      const raw = (ctx.args.join(' ') || piped || siteConfig.title).toUpperCase();
      const maxChars = Math.max(4, Math.floor((ctx.cols || 80) / 4));
      const text = raw.slice(0, maxChars);
      const rows = [0, 1, 2, 3, 4].map((r) =>
        [...text].map((ch) => (FONT_3X5[ch] ?? FONT_3X5[' '])[r]).join(' '),
      );
      return `\x1b[1;34m${rows.join('\n')}\x1b[0m\n`;
    },

    sudo: ({ args }) => {
      if (args.length === 0) return { exitCode: 1 };
      const joined = args.join(' ');
      if (args[0] === 'rm' && /-(?=.*r)(?=.*f)|-rf|-fr/.test(joined) && /\s\/(\*|\s|$)/.test(` ${joined} `)) {
        return `\x1b[31mrm:\x1b[0m nice try. /mnt/blog is protected by pure static optimism. (0 files harmed)\n`;
      }
      if (joined === 'make me a sandwich') return `\x1b[32mOkay.\x1b[0m\n`;
      if (args[0] === 'coffee') return `\x1b[33mpriority brew queued. run 'coffee'.\x1b[0m\n`;
      return `\x1b[31m${siteConfig.author} is not in the sudoers file. This incident will be reported.\x1b[0m\n`;
    },

    coffee: async (ctx) => {
      const cup = [
        '   \x1b[90m( (\x1b[0m',
        '    \x1b[90m) )\x1b[0m',
        '  \x1b[33m........\x1b[0m',
        '  \x1b[33m|      |]\x1b[0m',
        '  \x1b[33m\\      /\x1b[0m',
        '   \x1b[33m`----’\x1b[0m  espresso ready. +10 WPM.\n',
      ].join('\n');

      if (!ctx.isTTY.stdout) return cup;

      const writer = ctx.stdout.getWriter();
      try {
        for (const step of ['grinding beans...', 'blooming grounds...', 'pulling shot...']) {
          if (ctx.signal.aborted) break;
          await writer.write(`\r\x1b[2K\x1b[33m☕ ${step}\x1b[0m`);
          if (!(await wait(280, ctx.signal))) break;
        }
        if (!ctx.signal.aborted) {
          await writer.write(`\r\x1b[2K${cup}`);
        }
      } finally {
        writer.releaseLock();
      }
      return ctx.signal.aborted ? 130 : 0;
    },

    matrix: async (ctx) => {
      const cols = Math.min(72, Math.max(24, ctx.cols || 60));
      const rows = Math.min(20, Math.max(10, (ctx.rows || 20) - 2));
      const glyphs = '01abcdefｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿ';
      const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * rows));
      const writer = ctx.stdout.getWriter();
      try {
        await writer.write('\x1b[?25l\x1b[2J');
        for (let frame = 0; frame < 22; frame++) {
          if (ctx.signal.aborted) break;
          let buf = '';
          for (let x = 0; x < cols; x += 2) {
            const y = drops[x] % rows;
            const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
            const prevY = (y - 1 + rows) % rows;
            const tailY = (y - 5 + rows) % rows;
            buf += `\x1b[${tailY + 1};${x + 1}H `;
            buf += `\x1b[${prevY + 1};${x + 1}H\x1b[32m${ch}`;
            buf += `\x1b[${y + 1};${x + 1}H\x1b[97m${ch}`;
            drops[x] = (drops[x] + 1) % rows;
          }
          await writer.write(buf);
          if (!(await wait(70, ctx.signal))) break;
        }
        await writer.write(`\x1b[${rows + 1};1H\x1b[0m\x1b[?25h\x1b[32mwake up, ${siteConfig.author}...\x1b[0m\n`);
      } finally {
        try {
          await writer.write('\x1b[0m\x1b[?25h');
        } catch {
          // Ignore if aborted/closed
        }
        writer.releaseLock();
      }
      return ctx.signal.aborted ? 130 : 0;
    },

    ping: async (ctx) => {
      const host = ctx.args.find((a) => !a.startsWith('-')) || 'minimal-blog.local';
      const writer = ctx.stdout.getWriter();
      try {
        await writer.write(`PING ${host} (127.0.0.1): 56 data bytes\n`);
        for (let i = 0; i < 4; i++) {
          if (!(await wait(320, ctx.signal))) break;
          const rtt = (0.03 + Math.random() * 0.04).toFixed(2);
          await writer.write(`64 bytes from 127.0.0.1: icmp_seq=${i} ttl=64 time=${rtt} ms\n`);
        }
        if (!ctx.signal.aborted) {
          await writer.write(
            `\n--- ${host} ping statistics ---\n4 packets transmitted, 4 received, 0% packet loss\n`,
          );
        }
      } finally {
        writer.releaseLock();
      }
      return ctx.signal.aborted ? 130 : 0;
    },

    random: ({ args }) => {
      const useNote = args.includes('--note');
      const shouldOpen = args.includes('-o') || args.includes('--open');
      if (useNote && notes.length > 0) {
        const pick = notes[Math.floor(Math.random() * notes.length)];
        const snippet = stripMdx(pick.content).slice(0, 140);
        return `\x1b[1;35m${pick.title}\x1b[0m \x1b[90m(${pick.date})\x1b[0m\n${snippet}...\n`;
      }
      if (posts.length === 0) return 'no posts found\n';
      const pick = posts[Math.floor(Math.random() * posts.length)];
      if (shouldOpen) {
        navigate(`/posts/${pick.slug}/`);
        return `opening /posts/${pick.slug}/...\n`;
      }
      const snippet = stripMdx(pick.content).slice(0, 140);
      return [
        `\x1b[1;36m${pick.title}\x1b[0m \x1b[90m(${pick.date} · ${pick.readingTime}m)\x1b[0m`,
        `${snippet}...`,
        `\x1b[90mrun: open ${pick.slug}\x1b[0m\n`,
      ].join('\n');
    },

    stats: () => {
      const totalMins = posts.reduce((acc, p) => acc + p.readingTime, 0);
      const avgWords = posts.length > 0 ? Math.round(totalWords / posts.length) : 0;
      const topTags = [...tags]
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
        .map((t) => `#${t.tag}(${t.count})`)
        .join(' ');
      const vm = getVmTelemetry();

      return [
        `\x1b[1;36mBlog Telemetry\x1b[0m`,
        `  posts: ${posts.length}  ·  notes: ${notes.length}  ·  words: ${totalWords.toLocaleString()} (avg ${avgWords}/post)  ·  read: ${totalMins}m`,
        `  top tags: ${topTags || 'none'}`,
        vm
          ? `\x1b[1;34mKernel Telemetry\x1b[0m\n  uptime: ${formatDuration(vm.uptimeMs)}  ·  compile: ${vm.compileMs.toFixed(0)}ms  ·  mem: ${vm.memoryMiB} MiB  ·  jit blocks: ${vm.jitBlocks}`
          : `\x1b[1;34mKernel Telemetry\x1b[0m\n  Linux 7.x wasm`,
        ``,
      ].join('\n');
    },

    search: ({ args }) => {
      const q = args.join(' ').trim().toLowerCase();
      if (!q) return 'usage: search <term>\n';

      const matches: string[] = [];
      for (const p of posts) {
        const hay = `${p.title} ${p.slug} ${p.tags.join(' ')} ${p.content}`.toLowerCase();
        if (hay.includes(q)) {
          matches.push(`\x1b[36m[post]\x1b[0m ${p.slug.padEnd(18)}  ${p.title}`);
        }
      }
      for (const n of notes) {
        const hay = `${n.title} ${n.slug} ${n.tags.join(' ')} ${n.content}`.toLowerCase();
        if (hay.includes(q)) {
          matches.push(`\x1b[35m[note]\x1b[0m ${n.slug.padEnd(18)}  ${n.title}`);
        }
      }
      return matches.length > 0
        ? `${matches.slice(0, 8).join('\n')}\n\x1b[90mrun: open <slug>\x1b[0m\n`
        : `no matches for '${q}'\n`;
    },

    help: () =>
      [
        '\x1b[1mBlog commands:\x1b[0m',
        '  posts, notes, tags     List site content',
        '  open <slug>            Open post or note in browser',
        '  random [--note] [-o]   Pick a random post or note',
        '  search <term>          Search posts & notes',
        '  stats                  Blog & live WASM kernel stats',
        '  theme <auto|light|dark> Switch site theme',
        '',
        '\x1b[1mFun & Linux:\x1b[0m',
        '  neofetch, cowsay, fortune, banner, coffee, matrix, ping, sudo, motd',
        '',
        'Files mounted at /mnt/blog. Shift+Esc leaves terminal focus.',
        '',
      ].join('\n'),
  };
}
