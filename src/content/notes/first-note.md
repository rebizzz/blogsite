---
title: "Next.js + Bun + Pagefind in ~10ms"
date: 2026-12-02
tags: ["til", "nextjs"]
---

Pagefind indexes the exported `out/` HTML after `next build` in ~10ms and lazy-loads only when the search dialog opens—zero search JS on normal page loads.
