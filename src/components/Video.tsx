'use client';

import { useEffect, useRef, useState } from 'react';
import { withBase } from '@/utils/url';

interface VideoProps {
  readonly src?: string;
  readonly poster?: string;
  readonly youtube?: string;
  readonly vimeo?: string;
  readonly title?: string;
  readonly caption?: string;
  readonly loop?: boolean;
  readonly muted?: boolean;
  readonly autoplay?: boolean;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d+$/;

export function Video({
  src,
  poster,
  youtube,
  vimeo,
  title,
  caption,
  loop = false,
  muted = false,
  autoplay = false,
}: VideoProps) {
  const [ytActive, setYtActive] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const validYoutube = youtube && YOUTUBE_ID_RE.test(youtube) ? youtube : undefined;
  const validVimeo = vimeo && VIMEO_ID_RE.test(vimeo) ? vimeo : undefined;
  const resolvedSrc = src ? withBase(src) : undefined;
  const resolvedPoster = poster ? withBase(poster) : undefined;

  useEffect(() => {
    if (ytActive) iframeRef.current?.focus();
  }, [ytActive]);

  return (
    <div className="video-block">
      {validYoutube ? (
        <div className={`video-embed${ytActive ? '' : ' yt-facade'}`}>
          {ytActive ? (
            <iframe
              ref={iframeRef}
              tabIndex={-1}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(validYoutube)}?autoplay=1`}
              title={title ?? 'YouTube video'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              <img
                src={`https://i.ytimg.com/vi/${encodeURIComponent(validYoutube)}/hqdefault.jpg`}
                alt={title ?? 'YouTube video thumbnail'}
                loading="lazy"
                decoding="async"
              />
              <button
                className="yt-play"
                type="button"
                aria-label={`Play ${title ?? 'YouTube video'}`}
                onClick={() => setYtActive(true)}
              >
                <svg viewBox="0 0 68 48" width="68" height="48" aria-hidden="true">
                  <path
                    d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z"
                    fill="#f00"
                  />
                  <path d="M45 24L27 14v20" fill="#fff" />
                </svg>
              </button>
            </>
          )}
        </div>
      ) : validVimeo ? (
        <div className="video-embed">
          <iframe
            src={`https://player.vimeo.com/video/${encodeURIComponent(validVimeo)}`}
            title={title ?? 'Vimeo video'}
            loading="lazy"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : resolvedSrc ? (
        <video
          controls
          preload="metadata"
          poster={resolvedPoster}
          loop={loop}
          muted={muted || autoplay}
          autoPlay={autoplay}
          playsInline={autoplay}
        >
          <source src={resolvedSrc} />
          Your browser does not support HTML5 video. <a href={resolvedSrc}>Download video</a>.
        </video>
      ) : null}
      {caption && <p className="video-caption">{caption}</p>}
    </div>
  );
}
