'use client';

import { useEffect, useRef } from 'react';

function initProgressFallback(): () => void {
  const progressEl = document.querySelector<HTMLElement>('.reading-progress');
  if (!progressEl || CSS.supports('animation-timeline', 'scroll()')) return () => {};

  let rafId = 0;
  const update = () => {
    rafId = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressEl.style.transform = `scaleX(${ratio})`;
  };
  const onScroll = () => {
    if (!rafId) rafId = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    window.removeEventListener('scroll', onScroll);
    if (rafId) window.cancelAnimationFrame(rafId);
  };
}

function addHeadingAnchors(container: Element): void {
  container.querySelectorAll<HTMLElement>('h2[id], h3[id]').forEach((heading) => {
    if (heading.querySelector('.heading-anchor')) return;
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = `#${heading.id}`;
    anchor.setAttribute('aria-label', `Link to ${heading.textContent ?? ''}`);
    anchor.textContent = '#';
    heading.appendChild(anchor);
  });
}

function initCopyButtons(container: Element): () => void {
  const cleanups: Array<() => void> = [];

  container.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
    const host = pre.closest<HTMLElement>('figure[data-rehype-pretty-code-figure]') ?? pre;
    if (host.querySelector('.code-bar') || host.querySelector('.copy-btn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.setAttribute('aria-live', 'polite');
    btn.textContent = 'Copy';

    let resetTimer: number | undefined;
    const onClick = async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      window.clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = 'Copied!';
      } catch {
        btn.textContent = 'Failed';
      }
      resetTimer = window.setTimeout(() => {
        btn.textContent = 'Copy';
      }, 1500);
    };

    btn.addEventListener('click', onClick);

    if (host !== pre) {
      const lang = pre.dataset.language || 'text';
      const bar = document.createElement('div');
      bar.className = 'code-bar';
      const label = document.createElement('span');
      label.className = 'code-lang';
      label.textContent = `$ ${lang}`;
      bar.append(label, btn);
      host.insertBefore(bar, pre);
    } else {
      host.appendChild(btn);
    }

    cleanups.push(() => {
      window.clearTimeout(resetTimer);
      btn.removeEventListener('click', onClick);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}

function initScrollRevealFallback(container: Element): () => void {
  if (
    CSS.supports('animation-timeline', 'view()') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return () => {};
  }

  const selector =
    'figure[data-rehype-pretty-code-figure], .callout, figure.figure, .gallery, .video-block, blockquote';
  const els = [...container.querySelectorAll<HTMLElement>(selector)];
  if (els.length === 0) return () => {};

  container.classList.add('reveal-fallback');
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = 'in';
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
  );

  els.forEach((el) => {
    const rect = el.getBoundingClientRect();
    el.dataset.reveal = rect.top < window.innerHeight * 0.92 ? 'in' : '';
    if (el.dataset.reveal !== 'in') io.observe(el);
  });

  return () => io.disconnect();
}

function initTocScrollSpy(): () => void {
  const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
  if (tocLinks.length === 0) return () => {};

  const headings = tocLinks
    .map((link) => document.getElementById(link.dataset.tocLink || ''))
    .filter((el): el is HTMLElement => Boolean(el));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        tocLinks.forEach((link) =>
          link.classList.toggle('active', link.dataset.tocLink === entry.target.id),
        );
      }
    },
    { rootMargin: '0px 0px -70% 0px', threshold: 0.1 },
  );

  headings.forEach((el) => observer.observe(el));
  return () => observer.disconnect();
}

function initFootnotePopovers(container: Element, popover: HTMLDivElement | null): () => void {
  if (!popover) return () => {};

  let hideTimer: number | undefined;
  let activeAnchor: HTMLAnchorElement | null = null;
  const cleanups: Array<() => void> = [];

  const hide = () => {
    window.clearTimeout(hideTimer);
    popover.hidden = true;
    activeAnchor?.removeAttribute('aria-describedby');
    activeAnchor = null;
  };

  const show = (anchor: HTMLAnchorElement) => {
    const href = anchor.getAttribute('href');
    if (!href?.startsWith('#')) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;

    window.clearTimeout(hideTimer);
    const clone = target.cloneNode(true);
    if (!(clone instanceof HTMLElement)) return;
    clone.querySelectorAll('[data-footnote-backref]').forEach((b) => b.remove());
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));

    popover.replaceChildren(...clone.childNodes);
    popover.hidden = false;

    activeAnchor?.removeAttribute('aria-describedby');
    activeAnchor = anchor;
    anchor.setAttribute('aria-describedby', popover.id);

    const rect = anchor.getBoundingClientRect();
    const offsetParent = popover.offsetParent instanceof HTMLElement ? popover.offsetParent : null;
    const parentRect = offsetParent
      ? offsetParent.getBoundingClientRect()
      : { left: -window.scrollX, top: -window.scrollY };

    const popoverWidth = Math.min(320, window.innerWidth - 24);
    const minLeft = 12 - parentRect.left;
    const maxLeft = window.innerWidth - 12 - popoverWidth - parentRect.left;
    const desiredLeft = rect.left - parentRect.left - popoverWidth / 2 + rect.width / 2;
    const clampedLeft = Math.max(minLeft, Math.min(desiredLeft, maxLeft));
    const anchorCenterX = rect.left - parentRect.left + rect.width / 2;
    const arrowX = Math.max(14, Math.min(popoverWidth - 14, anchorCenterX - clampedLeft));

    popover.style.setProperty('--arrow-x', `${arrowX}px`);
    popover.style.top = `${rect.bottom - parentRect.top + 10}px`;
    popover.style.left = `${clampedLeft}px`;
  };

  const scheduleHide = () => {
    hideTimer = window.setTimeout(hide, 180);
  };

  container.querySelectorAll<HTMLAnchorElement>('a[data-footnote-ref]').forEach((anchor) => {
    const onEnter = () => show(anchor);
    const onLeave = () => scheduleHide();
    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      if (!popover.hidden && activeAnchor === anchor) hide();
      else show(anchor);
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
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !popover.hidden) hide();
  };
  const onDocClick = (e: MouseEvent) => {
    if (popover.hidden) return;
    const target = e.target instanceof Node ? e.target : null;
    if (target && !popover.contains(target) && !activeAnchor?.contains(target)) hide();
  };

  popover.addEventListener('mouseenter', onPopoverEnter);
  popover.addEventListener('mouseleave', scheduleHide);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onDocClick);

  cleanups.push(() => {
    popover.removeEventListener('mouseenter', onPopoverEnter);
    popover.removeEventListener('mouseleave', scheduleHide);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('click', onDocClick);
  });

  return () => {
    window.clearTimeout(hideTimer);
    cleanups.forEach((fn) => fn());
  };
}

export function PostEnhancements() {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const content = document.querySelector('.post-content');
    if (!content) return;

    const cleanupProgress = initProgressFallback();
    addHeadingAnchors(content);
    const cleanupCopy = initCopyButtons(content);
    const cleanupReveal = initScrollRevealFallback(content);
    const cleanupToc = initTocScrollSpy();
    const cleanupFootnotes = initFootnotePopovers(content, popoverRef.current);

    return () => {
      cleanupProgress();
      cleanupCopy();
      cleanupReveal();
      cleanupToc();
      cleanupFootnotes();
    };
  }, []);

  return <div ref={popoverRef} className="footnote-popover" id="footnote-popover" role="tooltip" hidden />;
}
