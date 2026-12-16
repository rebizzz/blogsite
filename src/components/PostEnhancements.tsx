'use client';

import { useEffect, useRef } from 'react';

export function PostEnhancements() {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const content = document.querySelector('.post-content');
    if (!content) return;

    // 0. Reading progress bar fallback for browsers without CSS scroll-driven animations
    let cleanupProgress: (() => void) | undefined;
    const progressEl = document.querySelector<HTMLElement>('.reading-progress');
    if (progressEl && !CSS.supports('animation-timeline', 'scroll()')) {
      let rafId = 0;
      const updateProgress = () => {
        rafId = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        progressEl.style.transform = `scaleX(${ratio})`;
      };
      const onScroll = () => {
        if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
      };
      updateProgress();
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanupProgress = () => {
        window.removeEventListener('scroll', onScroll);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    // 1. Heading anchors
    content.querySelectorAll<HTMLElement>('h2[id], h3[id]').forEach((heading) => {
      if (heading.querySelector('.heading-anchor')) return;
      const anchor = document.createElement('a');
      anchor.className = 'heading-anchor';
      anchor.href = `#${heading.id}`;
      anchor.setAttribute('aria-label', `Link to ${heading.textContent ?? ''}`);
      anchor.textContent = '#';
      heading.appendChild(anchor);
    });

    // 2. Copy-code buttons
    content.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
      if (pre.querySelector('.copy-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.addEventListener('click', async () => {
        const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = 'Copied!';
          window.setTimeout(() => {
            btn.textContent = 'Copy';
          }, 1500);
        } catch {
          btn.textContent = 'Failed';
        }
      });
      pre.appendChild(btn);
    });

    // 3. TOC scrollspy
    const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
    const headings = tocLinks
      .map((link) => document.getElementById(link.dataset.tocLink || ''))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer =
      tocLinks.length > 0
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                tocLinks.forEach((link) =>
                  link.classList.toggle('active', link.dataset.tocLink === entry.target.id),
                );
              }
            },
            { rootMargin: '0px 0px -70% 0px', threshold: 0.1 },
          )
        : null;

    headings.forEach((el) => observer?.observe(el));

    // 4. Footnote popovers
    const popover = popoverRef.current;
    let hideTimer: number | undefined;
    const cleanups: Array<() => void> = [];

    if (popover) {
      const show = (anchor: HTMLAnchorElement) => {
        const href = anchor.getAttribute('href');
        if (!href?.startsWith('#')) return;
        const target = document.getElementById(href.slice(1));
        if (!target) return;

        window.clearTimeout(hideTimer);
        const clone = target.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('[data-footnote-backref]').forEach((b) => b.remove());
        popover.innerHTML = clone.innerHTML;
        popover.hidden = false;

        const rect = anchor.getBoundingClientRect();
        popover.style.top = `${rect.bottom + window.scrollY + 8}px`;
        popover.style.left = `${Math.min(
          Math.max(12, rect.left + window.scrollX - 120),
          window.innerWidth - 332,
        )}px`;
      };

      const scheduleHide = () => {
        hideTimer = window.setTimeout(() => {
          popover.hidden = true;
        }, 180);
      };

      content.querySelectorAll<HTMLAnchorElement>('a[data-footnote-ref]').forEach((anchor) => {
        const onEnter = () => show(anchor);
        const onLeave = () => scheduleHide();
        const onClick = (e: MouseEvent) => {
          e.preventDefault();
          show(anchor);
        };

        anchor.addEventListener('mouseenter', onEnter);
        anchor.addEventListener('focus', onEnter);
        anchor.addEventListener('mouseleave', onLeave);
        anchor.addEventListener('blur', onLeave);
        anchor.addEventListener('click', onClick);

        cleanups.push(() => {
          anchor.removeEventListener('mouseenter', onEnter);
          anchor.removeEventListener('focus', onEnter);
          anchor.removeEventListener('mouseleave', onLeave);
          anchor.removeEventListener('blur', onLeave);
          anchor.removeEventListener('click', onClick);
        });
      });

      const onPopoverEnter = () => window.clearTimeout(hideTimer);
      popover.addEventListener('mouseenter', onPopoverEnter);
      popover.addEventListener('mouseleave', scheduleHide);
      cleanups.push(() => {
        popover.removeEventListener('mouseenter', onPopoverEnter);
        popover.removeEventListener('mouseleave', scheduleHide);
      });
    }

    return () => {
      cleanupProgress?.();
      observer?.disconnect();
      window.clearTimeout(hideTimer);
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return <div ref={popoverRef} className="footnote-popover" id="footnote-popover" role="tooltip" hidden />;
}
