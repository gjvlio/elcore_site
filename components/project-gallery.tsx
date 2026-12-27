"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Maximize2, X } from "lucide-react"
import type { ProjectGalleryItem } from "@/lib/projects"

const EXIT_MS = 115

export function ProjectGallery({ items }: { items: ProjectGalleryItem[] }) {
  const [active, setActive] = useState<ProjectGalleryItem | null>(null)
  const [closing, setClosing] = useState(false)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)

  const dismiss = useCallback(() => {
    if (closing) return
    setClosing(true)
    closeTimerRef.current = window.setTimeout(() => {
      setActive(null)
      setClosing(false)
    }, EXIT_MS)
  }, [closing])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeBtnRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
      triggerRef.current?.focus()
    }
  }, [active, dismiss])

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => {
          const isDarkDiagram = item.src.endsWith(".svg")
          return (
            <button
              key={item.src}
              type="button"
              onClick={(e) => {
                triggerRef.current = e.currentTarget
                setClosing(false)
                setActive(item)
              }}
              className="group text-left overflow-hidden rounded-xl border border-border bg-card/60 hover:border-primary/50 transition-all active:scale-[0.99] flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <div
                className={`relative aspect-video w-full overflow-hidden ${
                  isDarkDiagram ? "bg-[#0f172a]" : "bg-white"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  alt={item.caption}
                  loading="lazy"
                  className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-background/85 backdrop-blur-sm border border-border px-2.5 py-1 text-[11px] font-mono text-foreground">
                  <Maximize2 className="h-3 w-3 text-primary" />
                  Zoom
                </span>
              </div>
              <p className="p-3 text-xs text-muted-foreground leading-relaxed">{item.caption}</p>
            </button>
          )
        })}
      </div>

      {/* Tap-to-zoom lightbox with Starter-Brain Bending Zoom enter + Fast-Exit dismiss */}
      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-caption"
          onClick={dismiss}
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 ${
            closing ? "lightbox-backdrop-exit" : "lightbox-backdrop-enter"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-2xl ${
              closing ? "lightbox-panel-exit" : "lightbox-panel-enter"
            }`}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
              <p id="lightbox-caption" className="text-xs sm:text-sm text-muted-foreground truncate">
                {active.caption}
              </p>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close zoom preview"
                onClick={dismiss}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className={`flex-1 overflow-auto p-3 sm:p-6 ${
                active.src.endsWith(".svg") ? "bg-[#0f172a]" : "bg-white"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={active.src} alt={active.caption} className="w-full h-auto object-contain mx-auto" />
            </div>
          </div>
        </div>
      )}
    </>
  )
}
