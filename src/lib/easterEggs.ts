import { siteConfig } from '@/config/site';

export const FORTUNES: readonly string[] = [
  'Simplicity is prerequisite for reliability. — Edsger W. Dijkstra',
  'Write programs that do one thing and do it well. — Doug McIlroy',
  'Talk is cheap. Show me the code. — Linus Torvalds',
  'Make it work, make it right, make it fast. — Kent Beck',
  'Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away. — Antoine de Saint-Exupéry',
  'Zero bytes of unused JavaScript is the fastest bundle. — Static Web Proverb',
  'Everything is a file—even your blog posts in /mnt/blog. — Plan 9 / Unix',
  'Premature optimization is the root of all evil. — Donald Knuth',
  'A good programmer looks both ways before crossing a one-way street. — Doug Linder',
  'There are two hard things in computer science: cache invalidation, naming things, and off-by-one errors.',
  'In Linux we trust; in wasm we sandbox.',
  'git commit -m "fix: everything" && git push --force-with-lease',
];

export function pickFortune(): string {
  return FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
}

export const COFFEE_ASCII = [
  'HTTP 418 I’m a teapot',
  '   ( (',
  '    ) )',
  '  ........',
  '  |      |]',
  '  \\      /',
  '   `----’  brewed locally in 0.4ms',
].join('\n');

let bannerPrinted = false;

export function printConsoleBanner(): void {
  if (bannerPrinted || typeof window === 'undefined') return;
  bannerPrinted = true;

  const isDark =
    document.documentElement.getAttribute('data-theme') === 'dark' ||
    (document.documentElement.getAttribute('data-theme') !== 'light' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const accent = isDark ? '#4385be' : '#205ea6';
  const green = isDark ? '#879a39' : '#66800b';
  const muted = '#878580';

  console.log(
    `%c    .--.\n   |o_o |  %c${siteConfig.title} %c(Linux 7.x wasm)\n%c   |:_/ |  %cpress '/' for :commands · '?' for keybindings\n%c  //   \\ \\ %cboot live kernel at /terminal/`,
    `color:${accent};font-family:monospace;font-weight:bold`,
    `color:${accent};font-family:monospace;font-weight:bold`,
    `color:${green};font-family:monospace`,
    `color:${accent};font-family:monospace;font-weight:bold`,
    `color:${muted};font-family:monospace`,
    `color:${accent};font-family:monospace;font-weight:bold`,
    `color:${muted};font-family:monospace`,
  );
}
