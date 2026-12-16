# Writing Guide

This blog uses **Next.js (App Router static export)**, **MDX**, and **Bun** inside `nix-shell`.

---

## 1. Starting the Nix Shell & Previewing

From the repository root:

```bash
nix-shell
```

First-time setup (if `node_modules` isn't installed yet):
```bash
bun install
```

Daily commands inside `nix-shell`:
- **Live dev server** (auto-reloads on save):
  ```bash
  bun run dev
  ```
  Open `http://localhost:3000`.
- **Build static site** (outputs to `./out/` + Pagefind index):
  ```bash
  bun run build
  ```
- **Type-check TypeScript**:
  ```bash
  bun run check
  ```

---

## 2. Creating a New Blog Post

Posts live in `src/content/posts/` as either `<slug>.mdx` or `<slug>/index.mdx`. All MDX components (`<Figure />`, `<Gallery />`, `<Video />`, `<Callout />`) are pre-registered—no imports needed.

### Frontmatter
```yaml
---
title: "My First Post"
date: 2026-12-02
description: "Short summary shown on the home page and RSS feed."
tags: ["notes", "nextjs"]
draft: false
---
```

### Short-Form Notes
Short notes live in `src/content/notes/*.md` (or `.mdx`) and render on `/notes`:
```yaml
---
title: "Quick TIL"
date: 2026-12-02
tags: ["til"]
draft: false
---
```

---

## 3. Adding Images

Put post images under `public/posts/<slug>/` (or anywhere in `public/`) and reference them with root-relative paths—`basePath` is handled automatically:

```mdx
<Figure
  src="/posts/my-trip/cover.jpg"
  alt="Mountain sunrise"
  caption="View from the ridge at 6am."
/>
```

Standard Markdown images also work:
```markdown
![Alt text describing the image](/posts/my-trip/cover.jpg)
```

---

## 4. Adding Image Galleries

Use `<Gallery />` to render a responsive grid (2 columns on mobile, configurable on desktop via `cols={...}`):

```mdx
<Gallery
  images={[
    { src: '/posts/my-trip/photo-1.jpg', alt: 'Trailhead' },
    { src: '/posts/my-trip/photo-2.jpg', alt: 'Ridge' },
    { src: '/posts/my-trip/photo-3.jpg', alt: 'Summit' },
  ]}
  cols={3}
  caption="Weekend hike snapshots"
/>
```

Clicking any image opens it in the built-in lightbox with keyboard navigation (`←`, `→`, `Esc`).

---

## 5. Embedding Videos

### Local Video (`.mp4`, `.webm`)
Put the video in `public/videos/` and reference it:

```mdx
<Video src="/videos/clip.mp4" poster="/videos/thumb.jpg" caption="Local demo recording" />
```

Optional boolean props: `loop`, `muted`, `autoplay`.

### YouTube (privacy-enhanced `youtube-nocookie.com`)
Pass only the video ID (the part after `v=`):

```mdx
<Video youtube="dQw4w9WgXcQ" caption="Talk recording" />
```

### Vimeo
Pass only the numeric video ID:

```mdx
<Video vimeo="123456789" caption="Short film" />
```

---

## 6. Callouts (Admonitions)

Use `<Callout />` (`type="note" | "tip" | "warn"`) in `.mdx` posts for highlighted notes:

```mdx
<Callout type="tip" title="Pro Tip">
  Hovering links automatically prefetches the next page.
</Callout>
```

---

## 7. Deploying

1. Set `SITE_URL` to your production domain (e.g. `https://example.com`) and `BASE_PATH` if hosted under a subpath (e.g. `/blogsite`).
2. Run `nix-shell --run "bun run build"`.
3. Deploy the generated `out/` directory to Cloudflare Pages, GitHub Pages, Nginx, Caddy, Netlify, or any static host.
