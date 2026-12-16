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
    const figure = pre.closest<HTMLElement>('figure[data-rehype-pretty-code-figure]');
    const host = figure ?? pre;
    if (host.querySelector('.code-bar') || host.querySelector('.copy-btn')) return;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-btn';
    copyBtn.setAttribute('aria-live', 'polite');
    copyBtn.textContent = 'Copy';

    let resetTimer: number | undefined;
    const onCopy = async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      window.clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(code);
        copyBtn.textContent = 'Copied!';
      } catch {
        copyBtn.textContent = 'Failed';
      }
      resetTimer = window.setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1500);
    };
    copyBtn.addEventListener('click', onCopy);

    if (figure) {
      const wrapBtn = document.createElement('button');
      wrapBtn.type = 'button';
      wrapBtn.className = 'copy-btn wrap-btn';
      wrapBtn.setAttribute('aria-pressed', 'false');
      wrapBtn.textContent = 'Wrap';
      const onWrap = () => {
        const wrapped = pre.dataset.wrap === 'true';
        pre.dataset.wrap = wrapped ? 'false' : 'true';
        wrapBtn.setAttribute('aria-pressed', wrapped ? 'false' : 'true');
      };
      wrapBtn.addEventListener('click', onWrap);

      const titleEl = figure.querySelector<HTMLElement>('figcaption[data-rehype-pretty-code-title]');
      const titleText = titleEl?.textContent?.trim();
      if (titleEl) titleEl.hidden = true;

      const lang = pre.dataset.language || 'text';
      const bar = document.createElement('div');
      bar.className = 'code-bar';

      const label = document.createElement('span');
      label.className = 'code-lang';
      label.textContent = titleText ? `$ ${lang} · ${titleText}` : `$ ${lang}`;

      const actions = document.createElement('div');
      actions.className = 'code-actions';
      actions.append(wrapBtn, copyBtn);

      bar.append(label, actions);
      figure.insertBefore(bar, pre);

      cleanups.push(() => wrapBtn.removeEventListener('click', onWrap));
    } else {
      host.appendChild(copyBtn);
    }

    cleanups.push(() => {
      window.clearTimeout(resetTimer);
      copyBtn.removeEventListener('click', onCopy);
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
  let openedAt = 0;
  const cleanups: Array<() => void> = [];

  const hide = () => {
    window.clearTimeout(hideTimer);
    popover.hidden = true;
    popover.classList.remove('is-above');
    activeAnchor?.removeAttribute('aria-describedby');
    activeAnchor = null;
  };

  const positionPopover = (anchor: HTMLAnchorElement) => {
    const rect = anchor.getBoundingClientRect();
    const offsetParent = popover.offsetParent instanceof HTMLElement ? popover.offsetParent : null;
    const parentRect = offsetParent
      ? offsetParent.getBoundingClientRect()
      : { left: -window.scrollX, top: -window.scrollY };

    const clientW = document.documentElement.clientWidth;
    const popoverWidth = Math.min(320, clientW - 24);
    const minLeft = 12 - parentRect.left;
    const maxLeft = clientW - 12 - popoverWidth - parentRect.left;
    const desiredLeft = rect.left - parentRect.left - popoverWidth / 2 + rect.width / 2;
    const clampedLeft = Math.max(minLeft, Math.min(desiredLeft, maxLeft));
    const anchorCenterX = rect.left - parentRect.left + rect.width / 2;
    const arrowX = Math.max(14, Math.min(popoverWidth - 14, anchorCenterX - clampedLeft));

    const popoverHeight = popover.offsetHeight;
    const flipAbove =
      rect.bottom + 10 + popoverHeight > window.innerHeight - 12 &&
      rect.top - 10 - popoverHeight > 12;

    popover.classList.toggle('is-above', flipAbove);
    popover.style.setProperty('--arrow-x', `${arrowX}px`);
    popover.style.left = `${clampedLeft}px`;
    popover.style.top = flipAbove
      ? `${rect.top - parentRect.top - popoverHeight - 10}px`
      : `${rect.bottom - parentRect.top + 10}px`;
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
    const wasHidden = popover.hidden || activeAnchor !== anchor;
    popover.hidden = false;

    activeAnchor?.removeAttribute('aria-describedby');
    activeAnchor = anchor;
    anchor.setAttribute('aria-describedby', popover.id);
    if (wasHidden) openedAt = performance.now();

    positionPopover(anchor);
  };

  const scheduleHide = () => {
    hideTimer = window.setTimeout(hide, 180);
  };

  container.querySelectorAll<HTMLAnchorElement>('a[data-footnote-ref]').forEach((anchor) => {
    const onEnter = () => show(anchor);
    const onLeave = () => scheduleHide();
    const onBlur = (e: FocusEvent) => {
      if (e.relatedTarget instanceof Node && popover.contains(e.relatedTarget)) return;
      scheduleHide();
    };
    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      // Ignore toggle-close if hover/focus just opened it within the same tap/click
      if (!popover.hidden && activeAnchor === anchor && performance.now() - openedAt > 250) {
        hide();
      } else {
        show(anchor);
      }
    };

    anchor.addEventListener('mouseenter', onEnter);
    anchor.addEventListener('focus', onEnter);
    anchor.addEventListener('mouseleave', onLeave);
    anchor.addEventListener('blur', onBlur);
    anchor.addEventListener('click', onClick);

    cleanups.push(() => {
      anchor.removeEventListener('mouseenter', onEnter);
      anchor.removeEventListener('focus', onEnter);
      anchor.removeEventListener('mouseleave', onLeave);
      anchor.removeEventListener('blur', onBlur);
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
  const onResize = () => {
    if (!popover.hidden && activeAnchor) positionPopover(activeAnchor);
  };

  popover.addEventListener('mouseenter', onPopoverEnter);
  popover.addEventListener('mouseleave', scheduleHide);
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onDocClick);
  window.addEventListener('resize', onResize, { passive: true });

  cleanups.push(() => {
    popover.removeEventListener('mouseenter', onPopoverEnter);
    popover.removeEventListener('mouseleave', scheduleHide);
    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('click', onDocClick);
    window.removeEventListener('resize', onResize);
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
