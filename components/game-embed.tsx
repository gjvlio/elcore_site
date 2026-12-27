"use client"

import { useEffect, useState } from "react"
import { Play } from "lucide-react"

// Starter-Brain 01#8 — 3x3 Dot Matrix Spiral Loader frames
const SPIRAL_FRAMES = [[0, 1], [1, 2], [2, 5], [5, 8], [8, 7], [7, 6], [6, 3], [3, 0], [4]]

function DotMatrixLoader() {
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % SPIRAL_FRAMES.length)
    }, 120)
    return () => window.clearInterval(id)
  }, [])

  const active = SPIRAL_FRAMES[frame]
  return (
    <div className="grid grid-cols-3 gap-1.5" role="status" aria-label="Waking server">
      {Array.from({ length: 9 }).map((_, i) => {
        const lit = active.includes(i)
        return (
          <span
            key={i}
            className={`h-2 w-2 rounded-full transition-all duration-150 ${
              lit ? "scale-110 bg-primary opacity-100 shadow-[0_0_8px_var(--primary)]" : "scale-90 bg-primary/25 opacity-45"
            }`}
          />
        )
      })}
    </div>
  )
}

/**
 * Click-to-load iframe for an embeddable web game (e.g. a HuggingFace Space).
 * Avoids paying the host's cold-start (~30s) on every page visit — the iframe
 * mounts only after the user opts in.
 */
export function GameEmbed({
  src,
  title,
  className = "",
}: {
  src: string
  title: string
  className?: string
}) {
  const [launched, setLaunched] = useState(false)
  const [loaded, setLoaded] = useState(false)

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border bg-card ${className}`}
    >
      {!launched ? (
        <button
          type="button"
          onClick={() => setLaunched(true)}
          className="group flex h-full w-full flex-col items-center justify-center gap-4 p-12 text-center transition-colors hover:bg-muted/30"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 border border-primary/30 transition-all group-hover:scale-110 group-hover:bg-primary/20">
            <Play className="h-7 w-7 text-primary translate-x-0.5" />
          </span>
          <span className="text-lg font-semibold">Launch {title}</span>
          <span className="max-w-sm text-sm text-muted-foreground">
            Runs live on HuggingFace Spaces. The server sleeps when idle, so first load may take ~30s to wake.
          </span>
        </button>
      ) : (
        <>
          {!loaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-card">
              <DotMatrixLoader />
              <p className="text-sm font-mono text-muted-foreground">Waking server… first load can take ~30s.</p>
            </div>
          )}
          <iframe
            src={src}
            title={title}
            onLoad={() => setLoaded(true)}
            allow="fullscreen; autoplay; gamepad"
            className="h-full w-full"
          />
        </>
      )}
    </div>
  )
}
