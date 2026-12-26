"use client"

import { useEffect, useRef, useState } from "react"

const PLACEHOLDER = "/projects/placeholder.svg"

/**
 * Browser/device-chrome framed preview of a project's demo video/image.
 * Supports both landscape (16:9) and portrait (phone/vertical) captures without cropping,
 * and pauses videos automatically when scrolled off-screen to save battery/CPU on low-end phones.
 */
export function ProjectPreview({
  src,
  alt,
  orientation = "landscape",
  variant = "card",
  className = "",
}: {
  src: string
  alt: string
  orientation?: "landscape" | "portrait"
  variant?: "card" | "detail"
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const isVideo = /\.(mp4|webm)$/i.test(src)
  const isPortrait = orientation === "portrait"
  const isPortraitDetail = isPortrait && variant === "detail"

  // Pause video decoding when off-screen so low-end phones never decode multiple videos at once
  useEffect(() => {
    if (!isVideo || failed) return
    const video = videoRef.current
    if (!video) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? false
        if (visible) {
          video.play().catch(() => {
            // Ignore autoplay rejection on restrictive power modes
          })
        } else {
          video.pause()
        }
      },
      { rootMargin: "80px 0px", threshold: 0.1 },
    )

    observer.observe(video)
    return () => observer.disconnect()
  }, [isVideo, failed])

  return (
    <div
      className={`overflow-hidden rounded-lg border border-border bg-card shadow-lg shadow-primary/5 ${
        isPortraitDetail ? "max-w-[360px] mx-auto" : ""
      } ${className}`}
    >
      {/* window chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border bg-muted/40">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-secondary/70" />
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-primary/70" />
        <span className="ml-2 truncate text-[11px] font-mono text-muted-foreground">{alt}</span>
      </div>
      {/* media */}
      <div
        className={`w-full ${
          isPortraitDetail
            ? "aspect-[3/5] bg-zinc-950"
            : isPortrait
              ? "aspect-video bg-zinc-950/95 flex items-center justify-center p-1.5"
              : "aspect-video bg-background"
        }`}
      >
        {isVideo && !failed ? (
          <video
            ref={videoRef}
            src={src}
            aria-label={alt}
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            className={
              isPortrait
                ? "h-full w-full object-contain rounded-[4px]"
                : "h-full w-full object-cover"
            }
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={failed ? PLACEHOLDER : src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
            className={isPortrait ? "h-full w-full object-contain" : "h-full w-full object-cover"}
          />
        )}
      </div>
    </div>
  )
}
