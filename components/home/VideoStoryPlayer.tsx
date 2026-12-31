"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export function VideoStoryPlayer({
  src,
  poster,
  label,
}: {
  src: string;
  poster: string;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  function start() {
    setStarted(true);
    const video = videoRef.current;
    if (!video) return;
    video.focus();
    void video.play();
  }

  /** Only one story should be audible at a time. */
  function pauseOthers() {
    document.querySelectorAll<HTMLVideoElement>("video[data-story]").forEach((other) => {
      if (other !== videoRef.current) other.pause();
    });
  }

  return (
    <div className="group relative aspect-square overflow-hidden rounded-3xl bg-black shadow-2xl shadow-black/30 ring-1 ring-white/15">
      {/* preload="none": each file is ~100 MB, so nothing downloads until play. */}
      <video
        ref={videoRef}
        data-story
        src={src}
        preload="none"
        controls={started}
        playsInline
        onPlay={pauseOthers}
        aria-label={label}
        tabIndex={started ? 0 : -1}
        className="h-full w-full object-cover"
      />
      {!started ? (
        <button
          type="button"
          onClick={start}
          aria-label={`Play ${label}`}
          className="absolute inset-0 cursor-pointer rounded-3xl focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-brand-teal"
        >
          <Image
            src={poster}
            alt=""
            fill
            sizes="(max-width: 768px) 320px, 360px"
            className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-brand-navy/70 via-transparent to-transparent" />
          <span className="absolute bottom-5 left-5 flex items-center gap-3 rounded-full bg-white/95 py-2 pr-5 pl-2 text-sm font-semibold text-brand-navy shadow-lg">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-teal text-white transition-transform duration-300 group-hover:scale-110">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-0.5 h-4 w-4">
                <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86a1 1 0 0 0-1.5.86z" />
              </svg>
            </span>
            Watch story
          </span>
        </button>
      ) : null}
    </div>
  );
}
