# Blogsite

A fast, minimal static blog built with **Next.js 16 (App Router, static export)**, **MDX**, **Pagefind**, and **Bun**—configured with a reproducible Nix shell and ready for Cloudflare Pages or GitHub Pages.

**Live demo:** https://rebiz.pages.dev

![Blogsite preview](docs/preview.png)

## Features

- **Fast static export** — Pre-rendered HTML via React Server Components (`output: 'export'`), automatic `<Link>` prefetching, and native CSS View Transitions (`@view-transition`).
- **Media-ready MDX** — Built-in `<Figure />`, `<Gallery />` (responsive grid + native `<dialog>` lightbox), `<Video />` (lite YouTube facade, Vimeo, and local MP4/WebM), and `<Callout />` with `remark-gfm` and `rehype-pretty-code` (`shiki`).
- **Editorial reading UX** — Reading time estimates, CSS scroll-driven progress bar, collapsible table of contents with ScrollSpy, hover footnote popovers, copy-code buttons, and heading anchors.
- **Offline search** — Static full-text search indexed by Pagefind (`/` or `⌘K`) with keyboard navigation (`↑`/`↓`/`↵`), lazy-loaded only when opened.
- **Dynamic OG cards, RSS & SEO** — Build-time `1200×630` PNG social cards (`satori` + `sharp`), an XSL-styled `/rss.xml` feed, `sitemap.xml`, `robots.txt`, and an adaptive light/dark SVG favicon.
- **Notes & slash pages** — Short-form `/notes` stream, year-grouped `/archive`, `/tags`, `/about`, `/now`, `/colophon`, and a branded `404` page.
- **Optional Cloudflare counter** — Privacy-first Cloudflare Worker + KV script (`workers/visitor-counter.ts`) for per-post views and unique visitors.

## Getting Started

With Nix:

```bash
nix-shell --run "bun install && bun run dev"
```

Without Nix (requires [Bun](https://bun.sh)):

```bash
bun install
bun run dev
```

Open `http://localhost:3000`. See [GUIDE.md](GUIDE.md) for how to write posts and embed images, galleries, and videos.

## Configuration

Edit [`src/config/site.ts`](src/config/site.ts) to customize your site title, description, author, social links, and optional Cloudflare Worker counter URL (or copy `.env.example` to `.env`).

## Deploying

### Cloudflare Pages
- **Build command**: `bun run build`
- **Build output directory**: `out`
- **Environment variables** (optional): `SITE_URL=https://your-site.pages.dev`

### GitHub Pages
1. Push to `main`.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds with `BASE_PATH` / `SITE_URL` and publishes `out/` automatically.

## License

[MIT](LICENSE)
