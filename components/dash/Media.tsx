"use client";

import { useEffect, useRef, useState } from "react";
import { IconPlay } from "./icons";

/** Round profile photo. Instagram CDN links expire, so a broken one falls back to the first letter. */
export function Avatar({ src, name }: { src?: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="avatar" aria-hidden="true">
        {name.replace(/^@/, "").slice(0, 1).toUpperCase()}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="avatar" src={src} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
}

/**
 * Post thumbnail. Images load lazily; a video only gets its file once the card scrolls near the screen,
 * and then shows its first frame. Missing or expired files show a quiet placeholder.
 */
export function Thumb({ url, video, note, poster }: { url?: string; video: boolean; note?: string; poster?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(!video);
  const [posterBroken, setPosterBroken] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!video || !url || near) return;
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [video, url, near]);

  // A video's cover image is far lighter than its file: use it whenever Instagram gave one.
  if (video && poster && !posterBroken && url) {
    return (
      <div className="post-media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poster} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setPosterBroken(true)} />
      </div>
    );
  }

  const show = url && !broken;
  return (
    <div ref={box} className="post-media">
      {show && !video && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      )}
      {show && video && near && <video src={`${url}#t=0.5`} muted playsInline preload="metadata" aria-hidden="true" onError={() => setBroken(true)} />}
      {!show && (
        <div className="post-media-empty">
          <IconPlay />
          {note ?? (video ? "No preview" : "No image")}
        </div>
      )}
    </div>
  );
}

/** A small cover for list rows: the cover image only, never the video file. */
export function MiniThumb({ src, video }: { src?: string; video: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="mini-thumb" aria-hidden="true">
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : video ? (
        <IconPlay />
      ) : null}
    </span>
  );
}

/** A cover card for the top of a ranking: image first, like a listing. */
export function Cover({ src, video }: { src?: string; video: boolean }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="cover-media">
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      ) : (
        <span className="post-media-empty">
          <IconPlay />
          {video ? "No preview" : "No image"}
        </span>
      )}
    </span>
  );
}
